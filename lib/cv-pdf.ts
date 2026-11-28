// Builds the CV PDF. Layout follows the owner's resume: centred navy name, italic title line, contact line,
// photo top right, navy section headings with a rule, bold title with an italic date on the right,
// italic subtitle, bullets, skills as "Category: a, b, c", then references.
import { PDFDocument, PDFString, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Item, Profile } from './data'
import { cvContacts, cvEntry, cvReferences, cvSectionLabels, cvSkillGroups } from './cv'

export type CvDetails = { address?: string | null; phone?: string | null; email?: string | null; linkedin_url?: string | null; portfolio_url?: string | null; reference_text?: string | null }
export type CvInput = {
  profile: Profile | null; details: CvDetails | null; items: Item[]
  order: string[]; summary: string; tagline: string; overrides: Record<string, string>
  photoPng?: Buffer | null; fontsDir?: string
}

const A4 = { width: 595.28, height: 841.89 }
const margin = 54
const navy = rgb(0.122, 0.22, 0.392), ink = rgb(0.1, 0.1, 0.1), grey = rgb(0.36, 0.36, 0.36), link = rgb(0.02, 0.36, 0.72), faint = rgb(0.6, 0.6, 0.6)

export async function buildCvPdf({ profile, details, items, order, summary, tagline, overrides, photoPng, fontsDir = path.join(process.cwd(), 'assets') }: CvInput) {
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  const font = async (file: string) => pdf.embedFont(await readFile(path.join(fontsDir, file)), { features: { liga: false, dlig: false, clig: false, calt: false } })
  const regular = await font('Carlito-Regular.ttf'), bold = await font('Carlito-Bold.ttf'), italic = await font('Carlito-Italic.ttf')
  const { width, height } = A4
  const contentWidth = width - margin * 2
  let page: PDFPage = pdf.addPage([width, height])
  let y = height - margin
  const clean = (value: unknown) => String(value ?? '').replace(/\r/g, '')

  const ensure = (needed: number) => { if (y - needed < margin) { page = pdf.addPage([width, height]); y = height - margin } }
  const wrap = (value: string, f: PDFFont, size: number, max: number, firstMax = max) => {
    const out: string[] = []
    let row = ''
    for (const word of value.split(/\s+/).filter(Boolean)) {
      const candidate = row ? `${row} ${word}` : word
      if (row && f.widthOfTextAtSize(candidate, size) > (out.length ? max : firstMax)) { out.push(row); row = word } else row = candidate
    }
    if (row) out.push(row)
    return out
  }
  const addLink = (x: number, yy: number, w: number, h: number, url: string) => {
    const annot = pdf.context.register(pdf.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [x, yy - 2, x + w, yy + h], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(url) } }))
    page.node.addAnnot(annot)
  }
  const text = (value: string, f: PDFFont, size: number, x: number, color = ink) => page.drawText(value, { x, y, size, font: f, color })
  const paragraph = (value: string, f = regular, size = 10, color = ink) => {
    for (const row of wrap(value, f, size, contentWidth)) { ensure(size * 1.3); text(row, f, size, margin, color); y -= size * 1.3 }
  }
  const bullet = (value: string) => {
    const size = 10, lead = size * 1.3
    wrap(value, regular, size, contentWidth - 20).forEach((row, index) => {
      ensure(lead)
      if (index === 0) text('•', regular, size, margin + 8)
      text(row, regular, size, margin + 20)
      y -= lead
    })
  }
  const heading = (label: string) => {
    ensure(52)
    y -= 10
    text(label.toUpperCase(), bold, 11.5, margin, navy)
    page.drawLine({ start: { x: margin, y: y - 4 }, end: { x: width - margin, y: y - 4 }, thickness: 0.9, color: navy })
    y -= 20
  }
  const entryHead = (title: string, date: string) => {
    ensure(40)
    const dateWidth = date ? italic.widthOfTextAtSize(date, 10) : 0
    if (date) text(date, italic, 10, width - margin - dateWidth, grey)
    for (const row of wrap(title, bold, 10.5, contentWidth, contentWidth - dateWidth - 16)) { ensure(14); text(row, bold, 10.5, margin); y -= 13.5 }
  }

  // Header
  const photoSize = 78
  const headerRight = photoPng ? width - margin - photoSize - 12 : width - margin
  const centre = (value: string, f: PDFFont, size: number) => margin + (headerRight - margin - f.widthOfTextAtSize(value, size)) / 2
  const headerTop = y
  const name = clean(profile?.display_name || 'Portfolio').toUpperCase()
  for (const row of wrap(name, bold, 18, headerRight - margin)) { text(row, bold, 18, centre(row, bold, 18), navy); y -= 21 }
  const sub = [tagline.trim(), clean(details?.address || profile?.location).trim()].filter(Boolean).join(' | ')
  if (sub) for (const row of wrap(sub, italic, 10.5, headerRight - margin)) { text(row, italic, 10.5, centre(row, italic, 10.5), grey); y -= 14 }
  if (order.includes('contact')) {
    const contacts = cvContacts({ phone: clean(details?.phone), email: clean(details?.email), linkedin_url: clean(details?.linkedin_url), portfolio_url: clean(details?.portfolio_url) }, profile)
    const sep = '  |  ', size = 9.5
    const rows: (typeof contacts)[] = [[]]
    for (const c of contacts) {
      const row = rows[rows.length - 1]
      if (row.length && regular.widthOfTextAtSize([...row, c].map(x => x.label).join(sep), size) > headerRight - margin) rows.push([c]); else row.push(c)
    }
    for (const row of rows.filter(r => r.length)) {
      let x = centre(row.map(c => c.label).join(sep), regular, size)
      row.forEach((c, index) => {
        if (index) { text(sep, regular, size, x, faint); x += regular.widthOfTextAtSize(sep, size) }
        const w = regular.widthOfTextAtSize(c.label, size), web = Boolean(c.url?.startsWith('http'))
        text(c.label, regular, size, x, c.url && !c.url.startsWith('tel:') ? link : grey)
        if (web) page.drawLine({ start: { x, y: y - 1.5 }, end: { x: x + w, y: y - 1.5 }, thickness: 0.5, color: link })
        if (c.url) addLink(x, y, w, size, c.url)
        x += w
      })
      y -= 13
    }
  }
  if (photoPng) {
    page.drawImage(await pdf.embedPng(photoPng), { x: width - margin - photoSize, y: headerTop - photoSize + 14, width: photoSize, height: photoSize })
    y = Math.min(y, headerTop - photoSize + 4)
  }
  y -= 4

  // Sections, in the order chosen in the editor
  for (const section of order) {
    if (section === 'contact') continue
    if (section === 'summary') {
      if (summary.trim()) { heading(cvSectionLabels.summary); for (const p of summary.split(/\n\s*\n/)) { paragraph(p.replace(/\s*\n\s*/g, ' ')); y -= 4 } }
      continue
    }
    const list = items.filter(item => item.kind === section)
    if (!list.length) continue
    heading(cvSectionLabels[section] || section)
    if (section === 'skills') {
      for (const [category, names] of cvSkillGroups(list)) {
        const label = `${category}: `, size = 10, lead = size * 1.35
        const labelWidth = bold.widthOfTextAtSize(label, size)
        ensure(lead)
        text(label, bold, size, margin, navy)
        wrap(names.join(', '), regular, size, contentWidth, contentWidth - labelWidth).forEach((row, index) => {
          if (index) ensure(lead)
          text(row, regular, size, index ? margin : margin + labelWidth)
          y -= lead
        })
      }
      y -= 4
      continue
    }
    list.forEach((item, index) => {
      const entry = cvEntry(item, overrides[item.id] || '')
      if (index) y -= 8
      entryHead(entry.title, entry.date)
      if (entry.subtitle) for (const row of wrap(entry.subtitle, italic, 9.5, contentWidth)) { ensure(13); text(row, italic, 9.5, margin, grey); y -= 12.5 }
      if (entry.lead) paragraph(entry.lead)
      entry.bullets.forEach(bullet)
    })
    y -= 4
  }

  const references = cvReferences(clean(details?.reference_text))
  if (references.length) {
    heading('References')
    references.forEach((ref, index) => {
      if (index) y -= 8
      ensure(14); text(ref.name, bold, 10, margin); y -= 13
      ref.rest.forEach(row => paragraph(row, regular, 9.5, grey))
    })
  }

  const displayName = clean(profile?.display_name || 'Portfolio')
  pdf.setTitle(`${displayName} CV`)
  pdf.setAuthor(displayName)
  pdf.setCreationDate(new Date())
  return pdf.save()
}
