// Turns portfolio items into CV entries. Shared by the CV preview and the PDF so both read the same.
import type { Item, Profile } from './data'
import { displayMonthYear } from './dates'

export type CvEntry = { title: string; date: string; subtitle: string; lead: string; bullets: string[] }
export type CvContact = { label: string; url?: string }

const s = (value: unknown) => String(value ?? '').trim()
const lines = (text: string) => text.split('\n').map(line => line.trim()).filter(Boolean)
const stripBullet = (line: string) => line.replace(/^[•\-*]\s*/, '')

function dateRange(d: Record<string, unknown>) {
  const start = s(d.start_date) ? displayMonthYear(s(d.start_date)) : ''
  const endRaw = s(d.end_date)
  const end = endRaw === 'Current' ? 'Present' : endRaw ? displayMonthYear(endRaw) : ''
  if (start || end) return [start, end].filter(Boolean).join(' – ')
  return s(d.issue_date) ? displayMonthYear(s(d.issue_date)) : ''
}

/** A CV entry for one item. `override` is the CV-only wording: one bullet per line. */
export function cvEntry(item: Item, override = ''): CvEntry {
  const d = item.data
  const custom = lines(override).map(stripBullet)
  if (item.kind === 'experience') {
    return {
      title: [s(d.role), s(d.organization)].filter(Boolean).join(' – '),
      date: dateRange(d),
      subtitle: [s(d.location), s(d.technologies)].filter(Boolean).join(' | '),
      lead: custom.length ? '' : s(d.summary),
      bullets: custom.length ? custom : lines(s(d.achievements)).map(stripBullet),
    }
  }
  if (item.kind === 'projects') {
    const description = s(d.description)
    const first = lines(description)[0] || ''
    const course = first.match(/^Course project for (.+?) at (.+?), (\d{4})\.?$/)
    const plain = first.match(/^Project, (\d{4})\.?$/)
    const tech = s(d.technologies)
    const bullets = custom.length ? custom : lines(description).filter(line => line.startsWith('•')).map(stripBullet)
    return {
      title: s(d.title),
      date: course?.[3] || plain?.[1] || '',
      subtitle: [course && `Course: ${course[1]}`, course?.[2], tech && `Technologies: ${tech}`].filter(Boolean).join(' | '),
      lead: bullets.length ? '' : s(d.summary),
      bullets,
    }
  }
  if (item.kind === 'education') {
    return {
      title: s(d.qualification),
      date: dateRange(d),
      subtitle: [s(d.institution), s(d.field)].filter(Boolean).join(' | '),
      lead: '',
      bullets: custom.length ? custom : lines(s(d.description)).map(stripBullet),
    }
  }
  if (item.kind === 'certifications') return { title: s(d.title), date: dateRange(d), subtitle: s(d.issuer), lead: '', bullets: custom }
  return { title: s(d.name), date: '', subtitle: '', lead: '', bullets: [] }
}

/** Skills grouped by category, in the order set in the admin. */
export function cvSkillGroups(items: Item[]) {
  const groups = new Map<string, string[]>()
  for (const item of items) {
    const category = s(item.data.category) || 'Other'
    groups.set(category, [...(groups.get(category) || []), s(item.data.name)])
  }
  return [...groups]
}

const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')

/** Phone, email and links for the header line. Profile links fill in what the CV details leave out. */
export function cvContacts(details: { phone?: string; email?: string; linkedin_url?: string; portfolio_url?: string }, profile: Profile | null): CvContact[] {
  const out: CvContact[] = []
  if (s(details.phone)) out.push({ label: s(details.phone), url: `tel:${s(details.phone).replace(/[^+\d]/g, '')}` })
  const email = s(details.email) || s(profile?.contact_email)
  if (email) out.push({ label: email, url: `mailto:${email}` })
  const urls = [s(details.linkedin_url), s(details.portfolio_url), ...(profile?.social_links || []).map(link => s(link.url))].filter(Boolean)
  const seen = new Set<string>()
  for (const url of urls) { const key = shortUrl(url).toLowerCase(); if (!seen.has(key)) { seen.add(key); out.push({ label: shortUrl(url), url }) } }
  return out
}

/** Reference blocks: separated by a blank line, first line is the name. */
export function cvReferences(text: string) {
  return text.split(/\n\s*\n/).map(block => lines(block)).filter(block => block.length).map(([name, ...rest]) => ({ name, rest }))
}

export const cvSectionLabels: Record<string, string> = {
  contact: 'Contact', summary: 'Professional summary', experience: 'Work experience', projects: 'Academic & personal projects',
  skills: 'Technical skills', education: 'Education', certifications: 'Certifications',
}
