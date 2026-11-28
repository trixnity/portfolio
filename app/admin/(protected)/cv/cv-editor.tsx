'use client'
import { useState } from 'react'
import type { Item, Profile } from '@/lib/data'
import { cvContacts, cvEntry, cvReferences, cvSectionLabels, cvSkillGroups } from '@/lib/cv'

// Same order as the owner's resume. The contact line sits in the header, so its place in the list does not matter.
const defaultOrder = ['contact', 'summary', 'education', 'skills', 'experience', 'projects', 'certifications']
const controlLabels: Record<string, string> = { ...cvSectionLabels, contact: 'Contact line' }
const itemTitle = (item: Item) => String(item.data.title || item.data.role || item.data.name || item.data.qualification || '')

type CvDetails = { address: string; phone: string; email: string; linkedin_url: string; portfolio_url: string; reference_text: string }

export default function CvEditor({ profile, details, items }: { profile: Profile | null; details: CvDetails; items: Item[] }) {
  const [sections, setSections] = useState(defaultOrder)
  const [enabled, setEnabled] = useState(defaultOrder)
  const [selected, setSelected] = useState(items.map(i => i.id))
  const [summary, setSummary] = useState(profile?.short_bio || '')
  const [tagline, setTagline] = useState('Software Engineering Student')
  const [overrides, setOverrides] = useState<Record<string, string>>({})
  const [photo, setPhoto] = useState(Boolean(profile?.photo_path))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function move(index: number, direction: number) { const next = [...sections]; const target = index + direction; if (target < 0 || target >= next.length) return; [next[index], next[target]] = [next[target], next[index]]; setSections(next) }
  const toggle = (id: string, on: boolean) => setSelected(on ? [...selected, id] : selected.filter(x => x !== id))
  async function download() {
    if (!window.confirm('Download this CV as a PDF?')) return
    setBusy(true); setError('')
    const response = await fetch('/api/cv', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sections: sections.filter(s => enabled.includes(s)), selected, summary, tagline, overrides, photo }) })
    if (!response.ok) { setError((await response.json().catch(() => ({}))).error || 'Could not generate CV'); setBusy(false); return }
    const blob = await response.blob()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${(profile?.display_name || 'Portfolio').replace(/[^a-z0-9-]+/gi, '-')}-CV.pdf`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    setBusy(false)
  }

  const chosen = (kind: string) => items.filter(i => i.kind === kind && selected.includes(i.id))
  const contacts = cvContacts(details, profile)
  const subline = [tagline.trim(), (details.address || profile?.location || '').trim()].filter(Boolean).join(' | ')
  const kindsInOrder = sections.filter(s => !['contact', 'summary'].includes(s))

  return <div className="cv-layout">
    <div className="cv-controls">
      <h2>Contents</h2>
      {sections.map((section, index) => <div key={section}>
        <label><input type="checkbox" checked={enabled.includes(section)} onChange={e => setEnabled(e.target.checked ? [...enabled, section] : enabled.filter(s => s !== section))} /> {controlLabels[section]}</label>
        <button className="secondary" type="button" aria-label={`Move ${controlLabels[section]} up`} onClick={() => move(index, -1)}>↑</button> <button className="secondary" type="button" aria-label={`Move ${controlLabels[section]} down`} onClick={() => move(index, 1)}>↓</button>
      </div>)}
      <label><input type="checkbox" checked={photo} onChange={e => setPhoto(e.target.checked)} disabled={!profile?.photo_path} /> Include profile photo</label>
      <div className="field"><label htmlFor="cv-tagline">Title under your name</label><input id="cv-tagline" value={tagline} maxLength={120} onChange={e => setTagline(e.target.value)} placeholder="e.g. Software Engineering Student" /></div>
      <div className="field"><label htmlFor="cv-summary">Professional summary</label><textarea id="cv-summary" value={summary} onChange={e => setSummary(e.target.value)} /></div>
      <h2>Entries</h2>
      {kindsInOrder.map(kind => {
        const list = items.filter(i => i.kind === kind)
        if (!list.length) return null
        if (kind === 'skills') return <div key={kind} className="field"><label>{cvSectionLabels.skills}</label>{cvSkillGroups(list).map(([category]) => {
          const group = list.filter(i => (String(i.data.category || '').trim() || 'Other') === category)
          const on = group.every(i => selected.includes(i.id))
          return <label key={category}><input type="checkbox" checked={on} onChange={e => setSelected(e.target.checked ? [...new Set([...selected, ...group.map(i => i.id)])] : selected.filter(id => !group.some(i => i.id === id)))} /> {category} <small>({group.length})</small></label>
        })}</div>
        return <div key={kind} className="field"><label>{cvSectionLabels[kind]}</label>{list.map(item => <div key={item.id}>
          <label><input type="checkbox" checked={selected.includes(item.id)} onChange={e => toggle(item.id, e.target.checked)} /> {itemTitle(item)} {item.status === 'draft' && <small>(draft)</small>}</label>
          {selected.includes(item.id) && <>
            <textarea aria-label={`CV wording for ${itemTitle(item)}`} placeholder={[cvEntry(item).lead, ...cvEntry(item).bullets].filter(Boolean).join('\n') || 'One bullet per line'} value={overrides[item.id] || ''} onChange={e => setOverrides({ ...overrides, [item.id]: e.target.value })} />
            {overrides[item.id] && <button className="secondary" type="button" onClick={() => setOverrides({ ...overrides, [item.id]: '' })}>Reset wording</button>}
          </>}
        </div>)}</div>
      })}
      <button disabled={busy} onClick={download}>{busy ? 'Preparing…' : 'Download PDF'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>

    <div className="cv-preview" aria-label="CV preview">
      <header className="cv-head">
        <div>
          <h1>{(profile?.display_name || 'Portfolio').toUpperCase()}</h1>
          {subline && <p className="cv-sub">{subline}</p>}
          {enabled.includes('contact') && <p className="cv-contacts">{contacts.map((c, i) => <span key={c.label}>{i > 0 && <span className="cv-sep"> | </span>}{c.url && !c.url.startsWith('tel:') ? <a href={c.url}>{c.label}</a> : c.label}</span>)}</p>}
        </div>
        {photo && profile?.photo_path && <img src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/profile/${profile.photo_path}`} alt="" width="78" height="78" />}
      </header>
      {sections.filter(s => enabled.includes(s) && s !== 'contact').map(section => {
        if (section === 'summary') return summary.trim() ? <section key={section}><h2>{cvSectionLabels.summary}</h2><p>{summary}</p></section> : null
        const list = chosen(section)
        if (!list.length) return null
        if (section === 'skills') return <section key={section}><h2>{cvSectionLabels.skills}</h2>{cvSkillGroups(list).map(([category, names]) => <p className="cv-skill" key={category}><b>{category}:</b> {names.join(', ')}</p>)}</section>
        return <section key={section}><h2>{cvSectionLabels[section]}</h2>{list.map(item => {
          const entry = cvEntry(item, overrides[item.id] || '')
          return <div className="cv-entry" key={item.id}>
            <div className="cv-entry-heading"><strong>{entry.title}</strong>{entry.date && <small className="cv-date">{entry.date}</small>}</div>
            {entry.subtitle && <p className="cv-subtitle">{entry.subtitle}</p>}
            {entry.lead && <p>{entry.lead}</p>}
            {entry.bullets.length > 0 && <ul>{entry.bullets.map(b => <li key={b}>{b}</li>)}</ul>}
          </div>
        })}</section>
      })}
      {cvReferences(details.reference_text).length > 0 && <section><h2>References</h2>{cvReferences(details.reference_text).map(ref => <div className="cv-entry" key={ref.name}><strong>{ref.name}</strong>{ref.rest.map(r => <p className="cv-ref" key={r}>{r}</p>)}</div>)}</section>}
    </div>
  </div>
}
