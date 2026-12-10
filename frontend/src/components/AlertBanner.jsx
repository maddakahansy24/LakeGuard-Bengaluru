import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

const VARIANTS = {
  error: {
    container: 'border-red-200 bg-red-50 text-red-900',
    icon: AlertCircle,
    iconColor: 'text-red-600',
  },
  success: {
    container: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
  info: {
    container: 'border-blue-200 bg-blue-50 text-blue-900',
    icon: Info,
    iconColor: 'text-blue-600',
  },
}

export default function AlertBanner({ variant = 'error', message, onDismiss }) {
  if (!message) return null

  const config = VARIANTS[variant] || VARIANTS.info
  const Icon = config.icon

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-md border px-3.5 py-2.5 text-sm ${config.container}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${config.iconColor}`} />
        <p className="leading-snug font-medium">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded p-0.5 opacity-70 transition hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
