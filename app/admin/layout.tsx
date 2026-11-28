import { sans, serif } from '../fonts'
import './admin.css'

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className={`admin ${sans.variable} ${serif.variable}`}>{children}</div>
}
