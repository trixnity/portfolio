import { notFound } from 'next/navigation'
import Link from 'next/link'
import { publicContent } from '@/lib/data'

export const dynamic = 'force-dynamic'

// Description blocks are separated by a blank line. A block whose first line is a short title and whose
// other lines start with a bullet becomes a heading and a list; everything else stays a paragraph.
function Description({ text }: { text: string }) {
  const bulletMark = /^[•*-]\s+/
  return <>{text.split(/\n\s*\n/).filter(Boolean).map((block, i) => {
    const lines = block.split('\n').map(line => line.trim()).filter(Boolean)
    const bullet = (line: string) => bulletMark.test(line)
    const title = lines.length > 1 && !bullet(lines[0]) && lines[0].length < 60 ? lines[0] : null
    const rest = title ? lines.slice(1) : lines
    return <section className="detail-block" key={i}>
      {title && <h2>{title}</h2>}
      {rest.every(bullet) ? <ul>{rest.map(line => <li key={line}>{line.replace(bulletMark, '')}</li>)}</ul> : <p>{rest.join(' ')}</p>}
    </section>
  })}</>
}
export default async function Project({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { items } = await publicContent()
  const project = items.find(item => item.kind === 'projects' && item.data.slug === slug)
  if (!project) notFound()
  const d = project.data
  const gallery = String(d.gallery_paths || '').split('\n').filter(Boolean)
  return <main className="wrap detail">
    <Link className="back-link" href="/#work"><span aria-hidden="true">←</span> All projects</Link>
    <header className="detail-head">
      <p className="eyebrow">Project</p>
      <h1>{String(d.title || '')}</h1>
      <p className="lead">{String(d.summary || '')}</p>
      <div className="detail-meta">
        {Boolean(d.technologies) && <p className="tech">{String(d.technologies)}</p>}
        {(Boolean(d.live_url) || Boolean(d.repository_url)) && <div className="detail-links">
          {Boolean(d.live_url) && <a className="primary-link" href={String(d.live_url)} target="_blank" rel="noopener noreferrer">Live project</a>}
          {Boolean(d.repository_url) && <a className="secondary-link" href={String(d.repository_url)} target="_blank" rel="noopener noreferrer">Source code</a>}
        </div>}
      </div>
    </header>
    {Boolean(d.cover_path) && <img className="detail-image" src={`/api/project-media/${d.cover_path}`} alt={`${d.title} cover`} />}
    <div className="detail-body"><Description text={String(d.description || '')} /></div>
    {gallery.map((src, i) => <img className="detail-image" src={`/api/project-media/${src}`} alt={`${d.title} screenshot ${i + 1}`} key={src} />)}
  </main>
}
