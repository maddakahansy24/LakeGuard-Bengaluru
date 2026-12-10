export const USER_ROLES = ['citizen', 'official', 'admin']

export const ROLE_LABELS = {
  citizen: 'Citizen',
  official: 'Official',
  admin: 'Admin',
}

export const ROLE_ROUTES = {
  citizen: '/citizen',
  official: '/official',
  admin: '/admin',
}

export const COMPLAINT_CATEGORIES = [
  'Plastic and solid waste',
  'Sewage discharge',
  'Water contamination',
  'Dead fish or aquatic life',
  'Illegal dumping',
  'Other environmental concerns',
]

export const COMPLAINT_STATUSES = ['Pending', 'In Progress', 'Resolved']

export const BENGALURU_LAKES = [
  'Bellandur Lake',
  'Varthur Lake',
  'Ulsoor Lake',
  'Agara Lake',
  'Hebbal Lake',
  'Madiwala Lake',
  'Sankey Tank',
  'Kaikondrahalli Lake',
  'Jakkur Lake',
  'Yelahanka Lake',
]

export const OTHER_LAKE_OPTION = 'Other (Specify)'

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]

export const STATUS_BADGE_CLASSES = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-blue-50 text-blue-800 border-blue-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
}

export const ROLE_BADGE_CLASSES = {
  citizen: 'bg-slate-100 text-slate-700 border-slate-200',
  official: 'bg-blue-50 text-blue-800 border-blue-200',
  admin: 'bg-indigo-50 text-indigo-800 border-indigo-200',
}

export function resolveImageUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return ''
  const trimmed = imageUrl.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const baseUrl = (
    import.meta.env.VITE_IMAGE_BASE_URL ?? 'http://localhost:5000'
  ).replace(/\/+$/, '')
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Unable to reach the LakeGuard server. Check your connection and API configuration.'
  }
  return error?.message || fallback
}
