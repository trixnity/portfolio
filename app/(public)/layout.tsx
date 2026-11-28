import { sans, serif } from '../fonts'
import './public.css'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className={`public ${sans.variable} ${serif.variable}`}>{children}</div>
}
