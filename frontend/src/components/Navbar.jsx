import { Droplets, LogOut, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ROLE_LABELS } from '../constants/lakeguard'
import { useAuth } from '../context/AuthContext'

export default function Navbar({ subtitle }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0F172A] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-800 text-sky-400">
            <Droplets className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold tracking-tight text-white sm:text-base">
                LakeGuard Bengaluru
              </span>
              {subtitle && (
                <span className="hidden rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300 sm:inline-block">
                  {subtitle}
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-400">
              Smart Lake Pollution Reporting &amp; Monitoring
            </p>
          </div>
        </div>

        {user && (
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs sm:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              <span className="max-w-[140px] truncate font-medium text-slate-100">
                {user.name}
              </span>
              <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[11px] font-semibold text-sky-300">
                {ROLE_LABELS[user.role] || user.role}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
