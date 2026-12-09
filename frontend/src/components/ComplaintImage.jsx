import { ImageOff } from 'lucide-react'
import { useState } from 'react'
import { resolveImageUrl } from '../constants/lakeguard'

export default function ComplaintImage({
  imageUrl,
  alt = 'Complaint evidence photograph',
  className = 'h-48 w-full object-cover',
  emptyLabel = 'No photo attached',
  compact = false,
}) {
  const resolvedSrc = resolveImageUrl(imageUrl)
  const [failedSrc, setFailedSrc] = useState('')
  const hasError = Boolean(resolvedSrc) && failedSrc === resolvedSrc

  if (!resolvedSrc || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center border border-slate-200 bg-slate-100 text-slate-400 ${className}`}
      >
        <ImageOff className={compact ? 'h-4 w-4' : 'h-6 w-6'} />
        {!compact && (
          <span className="mt-1.5 text-xs font-medium text-slate-500">
            {hasError ? 'Image unavailable' : emptyLabel}
          </span>
        )}
      </div>
    )
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(resolvedSrc)}
      className={className}
    />
  )
}
