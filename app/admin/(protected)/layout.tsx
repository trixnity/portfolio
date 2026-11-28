import { owner, SHORT_NAME } from '@/lib/data'
import AdminNavigation from './admin-navigation'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await owner() // Redirects to /admin/login unless the owner is signed in with MFA
  return <div className="admin-shell"><AdminNavigation name={SHORT_NAME} /><main className="admin-main">{children}</main></div>
}
