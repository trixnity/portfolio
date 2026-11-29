import Link from 'next/link'
import type { Metadata } from 'next'
import { publicContent, SHORT_NAME, type Item, type Kind } from '@/lib/data'
import { displayMonthYear } from '@/lib/dates'

export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> { const { name } = await publicContent(); return { title: `${name} | Portfolio`, description: `Selected work, experience, and ways to connect with ${name}.` } }
const text = (item: Item, key: string) => String(item.data[key] || '')
const by = (items: Item[], kind: Kind) => items.filter(item => item.kind === kind)

const Arrow = () => <svg className="arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>

export default async function Home() {
  const { profile, items, name } = await publicContent()
  const photo = profile?.photo_path && process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/profile/${profile.photo_path}` : null
  const projects = by(items, 'projects')
  const featured = projects.filter(item => item.data.is_featured === 'yes')
  const others = projects.filter(item => item.data.is_featured !== 'yes')
  const experience = by(items, 'experience')
  const skills = by(items, 'skills')
  const skillGroups = [...skills.reduce((groups, item) => groups.set(text(item, 'category') || 'Other', [...(groups.get(text(item, 'category') || 'Other') || []), item]), new Map<string, Item[]>())]
  const studies = [...by(items, 'education'), ...by(items, 'certifications')]
  return <>
    <header id="top" className="site-header">
      <Link className="wordmark" href="/">{SHORT_NAME}<span className="mark" aria-hidden="true" /></Link>
      <nav aria-label="Main navigation"><a href="#work">Work</a><a href="#about">About</a><a href="#experience">Experience</a><a className="nav-cta" href="#contact">Contact</a></nav>
    </header>
    <main>
      <section className={`hero wrap${photo ? ' has-photo' : ''}`}>
        <div className="hero-copy">
          <p className="intro">{name}{profile?.location && <span> · {profile.location}</span>}</p>
          <h1>{profile?.headline || `Projects and experience by ${name}`}</h1>
          {profile?.short_bio && <p className="lead">{profile.short_bio}</p>}
          <div className="hero-actions"><a className="primary-link" href="#work">See selected work</a><a className="secondary-link" href="#contact">Get in touch</a></div>
        </div>
        {photo && <figure className="hero-photo"><img src={photo} alt={`Portrait of ${name}`} width="480" height="600" /></figure>}
      </section>

      <section id="work" className="section wrap">
        <div className="section-heading"><h2>Selected work</h2><p>Projects and the problems they address</p></div>
        {featured.length > 0 && <div className="project-grid">
          {featured.map(item => {
            const href = `/projects/${text(item, 'slug')}`
            const cover = text(item, 'cover_path')
            return <article className="project" key={item.id}>
              {cover && <Link className="project-cover" href={href} tabIndex={-1} aria-hidden="true"><img src={`/api/project-media/${cover}`} alt="" width="800" height="500" loading="lazy" /></Link>}
              <div className="project-body">
                <p className="tech">{text(item, 'technologies') || 'Project'}</p>
                <h3><Link href={href}>{text(item, 'title')}</Link></h3>
                <p>{text(item, 'summary')}</p>
                <Link className="text-link" href={href}>View project<Arrow /></Link>
              </div>
            </article>
          })}
        </div>}
        {others.length > 0 && <>
          <h3 className="subheading">{featured.length ? 'More projects' : 'Projects'}</h3>
          <ul className="project-list">
            {others.map(item => <li key={item.id}>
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
        <div className="wrap about-grid">
          <h2>About</h2>
          <div>
            <p className="large-copy">{profile?.full_bio || profile?.short_bio || 'A little more about the person behind the work will appear here soon.'}</p>
            {profile?.location && <p className="muted">Based in {profile.location}</p>}
          </div>
        </div>
      </section>

      <section id="experience" className="section wrap">
        <div className="section-heading"><h2>Experience</h2><p>Where I have contributed</p></div>
        <div className="timeline">
          {experience.length ? experience.map(item => {
            const end = text(item, 'end_date')
            return <article className="timeline-row" key={item.id}>
              <div className="date">{displayMonthYear(text(item, 'start_date'))}{end && ` – ${displayMonthYear(end)}`}{end === 'Current' && <span className="mark" aria-hidden="true" />}</div>
              <div>
                <h3>{text(item, 'role')}</h3>
                <p className="muted">{text(item, 'organization')}{text(item, 'location') && ` · ${text(item, 'location')}`}</p>
                {text(item, 'summary') && <p>{text(item, 'summary')}</p>}
                {text(item, 'achievements') && <ul>{text(item, 'achievements').split('\n').filter(Boolean).map(a => <li key={a}>{a}</li>)}</ul>}
              </div>
            </article>
          }) : <p className="empty">Experience will appear here when published.</p>}
        </div>
      </section>

      <section className="section wrap split-sections">
        <div>
          <h2>Skills</h2>
          {skillGroups.length ? <div className="skill-groups">
            {skillGroups.map(([category, list]) => <div className="skill-group" key={category}>
              <h3>{category}</h3>
              <ul>{list.map(item => <li key={item.id}>{text(item, 'name')}</li>)}</ul>
            </div>)}
          </div> : <p className="empty">Skills will appear here when published.</p>}
        </div>
        <div>
          <h2>Education & certifications</h2>
          {studies.map(item => item.kind === 'education'
            ? <div className="study" key={item.id}><h3>{text(item, 'qualification')}</h3><p>{text(item, 'institution')}{text(item, 'field') && ` · ${text(item, 'field')}`}</p></div>
            : <div className="study" key={item.id}><h3>{text(item, 'title')}</h3><p>{text(item, 'issuer')}</p></div>)}
          {!studies.length && <p className="empty">Education and certifications will appear here when published.</p>}
        </div>
      </section>

      <section id="contact" className="contact-band">
        <div className="wrap">
          <p className="intro">Get in touch</p>
          <h2>Let’s talk about what you’re building</h2>
          {profile?.contact_email && <a className="contact-email" href={`mailto:${profile.contact_email}`}>{profile.contact_email}</a>}
          {!!profile?.social_links?.length && <div className="socials">{profile.social_links.map(link => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.label}</a>)}</div>}
        </div>
      </section>
    </main>
    <footer className="wrap footer"><span>© {new Date().getFullYear()} {name}</span><a href="#top">Back to top</a></footer>
  </>
}
