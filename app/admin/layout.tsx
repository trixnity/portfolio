import { sans, mono } from '../fonts'
import './admin.css'

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className={`admin ${sans.variable} ${mono.variable}`}>{children}</div>
}
