'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

// Page effects, all optional: without JavaScript the page shows everything as is.
// - header turns solid once the page scrolls
// - nav marks the section being read
// - blocks marked .reveal fade in as they enter the viewport
// - cards marked .spot get a soft light that follows the pointer
export default function Effects() {
  const pathname = usePathname()
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.public')
    const header = document.querySelector<HTMLElement>('.site-header')
    if (!root || !header) return
    const cleanups: (() => void)[] = []

    const onScroll = () => header.toggleAttribute('data-scrolled', window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    cleanups.push(() => window.removeEventListener('scroll', onScroll))

    const links = [...document.querySelectorAll<HTMLAnchorElement>('.site-header [data-section]')]
    const sections = links.map(link => document.getElementById(link.dataset.section || '')).filter((el): el is HTMLElement => !!el)
    if (sections.length) {
      const spy = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) links.forEach(link => link.toggleAttribute('data-active', link.dataset.section === entry.target.id))
      }, { rootMargin: '-45% 0px -50% 0px' })
      sections.forEach(section => spy.observe(section))
      cleanups.push(() => { spy.disconnect(); links.forEach(link => link.removeAttribute('data-active')) })
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const blocks = [...document.querySelectorAll<HTMLElement>('.reveal')]
    if (!reduced && 'IntersectionObserver' in window) {
      // Anything already on screen shows at once, so nothing visible blinks out.
      blocks.forEach(el => { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in') })
      root.classList.add('fx')
      const reveal = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('in'); reveal.unobserve(entry.target) }
      }, { rootMargin: '0px 0px -8% 0px' })
      blocks.filter(el => !el.classList.contains('in')).forEach(el => reveal.observe(el))
      cleanups.push(() => reveal.disconnect())
    }

    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>('.spot')
      if (!card) return
      const box = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${event.clientX - box.left}px`)
      card.style.setProperty('--my', `${event.clientY - box.top}px`)
    }
    root.addEventListener('pointermove', onMove)
    cleanups.push(() => root.removeEventListener('pointermove', onMove))

    return () => cleanups.forEach(fn => fn())
  }, [pathname])
  return null
}
