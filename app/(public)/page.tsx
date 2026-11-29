import Link from 'next/link'
import type { Metadata } from 'next'
import { publicContent, type Item, type Kind } from '@/lib/data'
import { displayMonthYear } from '@/lib/dates'

export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> { const { name } = await publicContent(); return { title: `${name} | Portfolio`, description: `Selected work, experience, and ways to connect with ${name}.` } }
const text = (item: Item, key: string) => String(item.data[key] || '')
const by = (items: Item[], kind: Kind) => items.filter(item => item.kind === kind)

const Arrow = () => <svg className="arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
const Heading = ({ index, title, note }: { index: string; title: string; note?: string }) =>
  <div className="section-heading reveal"><div><p className="eyebrow">{index}</p><h2>{title}</h2></div>{note && <p>{note}</p>}</div>

export default async function Home() {
  const { profile, items, name } = await publicContent()
  const photo = profile?.photo_path && process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/profile/${profile.photo_path}` : null
  const projects = by(items, 'projects')
  const featured = projects.filter(item => item.data.is_featured === 'yes')
  const others = projects.filter(item => item.data.is_featured !== 'yes')
  const experience = by(items, 'experience')
  const current = experience.find(item => text(item, 'end_date') === 'Current')
  const skills = by(items, 'skills')
  const skillGroups = [...skills.reduce((groups, item) => groups.set(text(item, 'category') || 'Other', [...(groups.get(text(item, 'category') || 'Other') || []), item]), new Map<string, Item[]>())]
  const studies = [...by(items, 'education'), ...by(items, 'certifications')]
  return <main>
    <section className="hero">
      <div className={`wrap hero-inner${photo ? ' has-photo' : ''}`}>
        <div className="hero-copy">
          {current
            ? <p className="status"><span className="live" aria-hidden="true" />Currently {text(current, 'role')} at {text(current, 'organization')}</p>
            : <p className="status">{name}</p>}
          <h1>{profile?.headline || `Projects and experience by ${name}`}</h1>
          {profile?.short_bio && <p className="lead">{profile.short_bio}</p>}
          <div className="hero-actions"><a className="primary-link" href="#work">See selected work<Arrow /></a><a className="secondary-link" href="#contact">Get in touch</a></div>
        </div>
        {photo && <figure className="hero-photo">
          <img src={photo} alt={`Portrait of ${name}`} width="480" height="600" />
          <figcaption><strong>{name}</strong>{profile?.location && <span>{profile.location}</span>}</figcaption>
        </figure>}
      </div>
    </section>

    <section id="work" className="section wrap">
      <Heading index="01" title="Selected work" note="Projects and the problems they address" />
      {featured.length > 0 && <div className="project-grid">
        {featured.map(item => {
          const href = `/projects/${text(item, 'slug')}`
          const cover = text(item, 'cover_path')
          return <article className="project spot reveal" key={item.id}>
            {cover && <Link className="project-cover" href={href} tabIndex={-1} aria-hidden="true"><img src={`/api/project-media/${cover}`} alt="" width="800" height="500" loading="lazy" /></Link>}
            <div className="project-body">
              <p className="tech">{text(item, 'technologies') || 'Project'}</p>
              <h3><Link href={href}>{text(item, 'title')}</Link></h3>
              <p>{text(item, 'summary')}</p>
              <span className="text-link" aria-hidden="true">View project<Arrow /></span>
            </div>
          </article>
        })}
      </div>}
      {others.length > 0 && <>
        <h3 className="subheading reveal">{featured.length ? 'More projects' : 'Projects'}</h3>
        <ul className="project-list">
          {others.map(item => <li key={item.id} className="reveal">
            <Link href={`/projects/${text(item, 'slug')}`}>
              <span className="project-list-title">{text(item, 'title')}</span>
              <span className="project-list-summary">{text(item, 'summary')}</span>
              <span className="tech">{text(item, 'technologies')}</span>
              <Arrow />
            </Link>
          </li>)}
        </ul>
      </>}
      {!projects.length && <p className="empty">Projects will appear here when published.</p>}
    </section>

    <section id="about" className="section about-band">
      <div className="wrap about-grid reveal">
        <div><p className="eyebrow">02</p><h2>About</h2></div>
        <div>
          <p className="large-copy">{profile?.full_bio || profile?.short_bio || 'A little more about the person behind the work will appear here soon.'}</p>
          {profile?.location && <p className="muted">Based in {profile.location}</p>}
        </div>
      </div>
    </section>

    <section id="experience" className="section wrap">
      <Heading index="03" title="Experience" note="Where I have contributed" />
      <div className="timeline">
        {experience.length ? experience.map(item => {
          const end = text(item, 'end_date')
          return <article className={`timeline-row reveal${end === 'Current' ? ' is-current' : ''}`} key={item.id}>
            <div className="date">{displayMonthYear(text(item, 'start_date'))}{end && ` – ${displayMonthYear(end)}`}</div>
            <div className="timeline-body">
              <h3>{text(item, 'role')}</h3>
              <p className="muted">{text(item, 'organization')}{text(item, 'location') && ` · ${text(item, 'location')}`}</p>
              {text(item, 'summary') && <p>{text(item, 'summary')}</p>}
              {text(item, 'achievements') && <ul>{text(item, 'achievements').split('\n').filter(Boolean).map(a => <li key={a}>{a}</li>)}</ul>}
            </div>
          </article>
        }) : <p className="empty">Experience will appear here when published.</p>}
      </div>
    </section>

    <section id="skills" className="section wrap split-sections">
      <div>
        <Heading index="04" title="Skills" />
        {skillGroups.length ? <div className="skill-groups">
          {skillGroups.map(([category, list]) => <div className="skill-group reveal" key={category}>
            <h3>{category}</h3>
            <ul>{list.map(item => <li key={item.id}>{text(item, 'name')}</li>)}</ul>
          </div>)}
        </div> : <p className="empty">Skills will appear here when published.</p>}
      </div>
      <div>
        <Heading index="05" title="Education & certifications" />
        {studies.map(item => item.kind === 'education'
          ? <div className="study reveal" key={item.id}><h3>{text(item, 'qualification')}</h3><p>{text(item, 'institution')}{text(item, 'field') && ` · ${text(item, 'field')}`}</p></div>
          : <div className="study reveal" key={item.id}><h3>{text(item, 'title')}</h3><p>{text(item, 'issuer')}</p></div>)}
        {!studies.length && <p className="empty">Education and certifications will appear here when published.</p>}
      </div>
    </section>

    <section id="contact" className="section wrap">
      <div className="contact-panel spot reveal">
        <p className="eyebrow">06</p>
        <h2>Let’s talk about what you’re building</h2>
        {profile?.contact_email && <a className="contact-email" href={`mailto:${profile.contact_email}`}>{profile.contact_email}<Arrow /></a>}
        {!!profile?.social_links?.length && <div className="socials">{profile.social_links.map(link => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.label}</a>)}</div>}
      </div>
    </section>
  </main>
}
