import { Calendar, MapPin, Tag, User, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  COMPLAINT_STATUSES,
  formatDateTime,
  getApiErrorMessage,
} from '../constants/lakeguard'
import AlertBanner from './AlertBanner'
import ComplaintImage from './ComplaintImage'
import { StatusBadge } from './StatusBadge'

function ComplaintModalBody({
  complaint,
  onClose,
  onSaveStatus,
  canEdit,
  currentUserId,
  currentUserRole,
}) {
  const [status, setStatus] = useState(complaint.status || 'Pending')
  const [remarks, setRemarks] = useState(complaint.remarks || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, saving])

  const assignedId = complaint.assignedTo?._id || complaint.assignedTo?.id
  const assignedToAnotherOfficial =
    currentUserRole === 'official' &&
    Boolean(assignedId) &&
    assignedId !== currentUserId

  const editable = canEdit && !assignedToAnotherOfficial

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!editable || !onSaveStatus) return

    setError('')
    setSaving(true)
    try {
      await onSaveStatus(complaint._id, { status, remarks: remarks.trim() })
      onClose()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update complaint status.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complaint-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose()
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2
                id="complaint-modal-title"
                className="truncate text-base font-semibold text-slate-900"
              >
                {complaint.lakeName}
              </h2>
              <StatusBadge status={complaint.status} />
            </div>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              ID: {complaint._id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="overflow-hidden rounded-md border border-slate-200 bg-slate-100">
              <ComplaintImage
                imageUrl={complaint.imageUrl}
                alt={`Evidence for ${complaint.lakeName}`}
                className="h-64 w-full bg-slate-900/5 object-contain sm:h-72"
              />
            </div>

            <div className="space-y-3 text-sm">
              <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-start gap-2 text-slate-700">
                  <Tag className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Category
                    </span>
                    <p className="font-medium text-slate-900">{complaint.category}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-slate-700">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Location
                    </span>
                    <p className="font-medium text-slate-900">{complaint.location}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-slate-700">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Reported By
                    </span>
                    <p className="font-medium text-slate-900">
                      {complaint.citizen?.name || 'Citizen'}
                      {complaint.citizen?.email ? ` (${complaint.citizen.email})` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-slate-700">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Submitted On
                    </span>
                    <p className="font-medium text-slate-900">
                      {formatDateTime(complaint.createdAt)}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Citizen Description
                </h3>
                <p className="mt-1 whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-800">
                  {complaint.description}
                </p>
              </div>
            </div>
          </div>

          {canEdit ? (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4 border-t border-slate-200 pt-4">
              {error && (
                <AlertBanner
                  variant="error"
                  message={error}
                  onDismiss={() => setError('')}
                />
              )}

              {assignedToAnotherOfficial && (
                <AlertBanner
                  variant="info"
                  message={`This case is currently assigned to ${
                    complaint.assignedTo?.name || 'another official'
                  }. Only the assigned official or an administrator can update its status.`}
                />
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="modal-status"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Resolution Status
                  </label>
                  <select
                    id="modal-status"
                    value={status}
                    disabled={!editable || saving}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:cursor-not-allowed disabled:bg-slate-100"
                  >
                    {COMPLAINT_STATUSES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="modal-remarks"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Official Remarks
                  </label>
                  <textarea
                    id="modal-remarks"
                    rows={3}
                    maxLength={1000}
                    disabled={!editable || saving}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Enter inspection findings, corrective action taken, or follow-up notes..."
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:cursor-not-allowed disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Close
                </button>
                {editable && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? 'Updating...' : 'Save Status & Remarks'}
                  </button>
                )}
              </div>
            </form>
          ) : (
            <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Official Remarks &amp; Assignment
                  </h3>
                  <span className="text-xs font-medium text-slate-600">
                    {complaint.assignedTo?.name
                      ? `Assigned Officer: ${complaint.assignedTo.name}`
                      : 'Awaiting official assignment'}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                  {complaint.remarks?.trim()
                    ? complaint.remarks
                    : 'Awaiting official review and inspection notes.'}
                </p>
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ComplaintInspectionModal({
  complaint,
  onClose,
  onSaveStatus,
  canEdit = true,
  currentUserId,
  currentUserRole,
}) {
  if (!complaint) return null

  return (
    <ComplaintModalBody
      key={complaint._id}
      complaint={complaint}
      onClose={onClose}
      onSaveStatus={onSaveStatus}
      canEdit={canEdit}
      currentUserId={currentUserId}
      currentUserRole={currentUserRole}
    />
  )
}
