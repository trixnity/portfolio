import Link from 'next/link'
import { publicContent, SHORT_NAME } from '@/lib/data'
import { sans, mono } from '../fonts'
import Effects from './effects'
import './public.css'

const sections = [['work', 'Work'], ['about', 'About'], ['experience', 'Experience'], ['skills', 'Skills']] as const
const initials = SHORT_NAME.split(' ').map(word => word[0]).join('')

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { profile, name } = await publicContent()
  const socials = profile?.social_links || []
  return <div className={`public ${sans.variable} ${mono.variable}`}>
    <header id="top" className="site-header">
      <div className="site-header-inner">
        <Link className="wordmark" href="/"><span className="monogram" aria-hidden="true">{initials}</span>{SHORT_NAME}<span className="mark" aria-hidden="true" /></Link>
        <nav aria-label="Main navigation">
          {sections.map(([id, label]) => <a key={id} href={`/#${id}`} data-section={id}>{label}</a>)}
          <a className="nav-cta" href="/#contact">Contact</a>
        </nav>
      </div>
    </header>

    {children}

    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Link className="wordmark" href="/"><span className="monogram" aria-hidden="true">{initials}</span>{SHORT_NAME}<span className="mark" aria-hidden="true" /></Link>
          {profile?.headline && <p>{profile.headline}</p>}
          {profile?.location && <p className="footer-meta">{profile.location}</p>}
        </div>
        <nav className="footer-col" aria-label="Footer">
          <h2>Site</h2>
          {sections.map(([id, label]) => <a key={id} href={`/#${id}`}>{label}</a>)}
          <a href="/#contact">Contact</a>
        </nav>
        <div className="footer-col">
          <h2>Elsewhere</h2>
          {profile?.contact_email && <a href={`mailto:${profile.contact_email}`}>Email</a>}
          {socials.map(link => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.label}</a>)}
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>© {new Date().getFullYear()} {name}</span>
        <span>Built with Next.js and Supabase</span>
        <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
      </div>
    </footer>
    <Effects />
  </div>
}
