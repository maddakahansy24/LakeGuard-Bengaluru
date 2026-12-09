import {
  ROLE_BADGE_CLASSES,
  ROLE_LABELS,
  STATUS_BADGE_CLASSES,
} from '../constants/lakeguard'

export function StatusBadge({ status }) {
  const classes =
    STATUS_BADGE_CLASSES[status] ||
    'bg-slate-100 text-slate-700 border-slate-200'

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${classes}`}
    >
      {status || 'Unknown'}
    </span>
  )
}

export function RoleBadge({ role }) {
  const classes =
    ROLE_BADGE_CLASSES[role] || 'bg-slate-100 text-slate-700 border-slate-200'

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${classes}`}
    >
      {ROLE_LABELS[role] || role}
    </span>
  )
}
