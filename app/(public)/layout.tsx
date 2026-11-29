import { sans, mono } from '../fonts'
import './public.css'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className={`public ${sans.variable} ${mono.variable}`}>{children}</div>
}
