import {
  Camera,
  Clock,
  Eye,
  FileText,
  MapPin,
  MessageSquareText,
  RefreshCw,
  Send,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { complaintService } from '../api/services'
import AlertBanner from '../components/AlertBanner'
import ComplaintImage from '../components/ComplaintImage'
import ComplaintInspectionModal from '../components/ComplaintInspectionModal'
import Navbar from '../components/Navbar'
import SearchableLakeSelect from '../components/SearchableLakeSelect'
import { StatusBadge } from '../components/StatusBadge'
import {
  ALLOWED_IMAGE_TYPES,
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  MAX_IMAGE_SIZE_BYTES,
  OTHER_LAKE_OPTION,
  formatDateTime,
  getApiErrorMessage,
} from '../constants/lakeguard'

export default function CitizenDashboard() {
  const [selectedLakeOption, setSelectedLakeOption] = useState('')
  const [customLakeName, setCustomLakeName] = useState('')
  const [category, setCategory] = useState(COMPLAINT_CATEGORIES[0])
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')

  const [complaints, setComplaints] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loadingList, setLoadingList] = useState(true)
  const [listError, setListError] = useState('')
  const [selectedComplaint, setSelectedComplaint] = useState(null)

  const fileInputRef = useRef(null)

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const fetchMyComplaints = useCallback(async (activeStatus = statusFilter) => {
    setLoadingList(true)
    setListError('')
    try {
      const response = await complaintService.getMyComplaints(
        activeStatus ? { status: activeStatus } : {}
      )
      setComplaints(response?.data?.complaints || [])
    } catch (err) {
      setListError(getApiErrorMessage(err, 'Failed to load your complaints.'))
    } finally {
      setLoadingList(false)
    }
  }, [statusFilter])

  useEffect(() => {
    fetchMyComplaints(statusFilter)
  }, [fetchMyComplaints, statusFilter])

  const handleOpenDetails = async (complaint) => {
    setSelectedComplaint(complaint)
    try {
      const response = await complaintService.getComplaintById(complaint._id)
      const fresh = response?.data?.complaint
      if (fresh) {
        setSelectedComplaint((current) =>
          current?._id === fresh._id ? fresh : current
        )
      }
    } catch {
      // Keep the already-loaded complaint visible if background refresh fails
    }
  }

  const clearSelectedFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setImageFile(null)
    setPreviewUrl('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setFormError('')

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFormError('Invalid image format. Please select a JPEG, PNG, or WebP photo.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFormError('Photo exceeds the 5 MB upload limit. Please choose a smaller image.')
      event.target.value = ''
      return
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setImageFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const resolvedLakeName =
    selectedLakeOption === OTHER_LAKE_OPTION
      ? customLakeName.trim()
      : selectedLakeOption.trim()

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setFormSuccess('')

    if (!resolvedLakeName || resolvedLakeName.length < 2) {
      setFormError('Please select a lake or enter a valid lake name (at least 2 characters).')
      return
    }
    if (!COMPLAINT_CATEGORIES.includes(category)) {
      setFormError('Please select a valid pollution category.')
      return
    }
    if (location.trim().length < 2) {
      setFormError('Please enter a specific landmark, gate, or coordinates (at least 2 characters).')
      return
    }
    if (description.trim().length < 10) {
      setFormError('Please provide a detailed description (at least 10 characters).')
      return
    }

    setSubmitting(true)
    try {
      const response = await complaintService.createComplaint({
        lakeName: resolvedLakeName,
        category,
        location: location.trim(),
        description: description.trim(),
        imageFile,
      })

      const createdComplaint = response?.data?.complaint
      setFormSuccess('Pollution complaint submitted successfully.')
      setSelectedLakeOption('')
      setCustomLakeName('')
      setCategory(COMPLAINT_CATEGORIES[0])
      setLocation('')
      setDescription('')
      clearSelectedFile()

      if (createdComplaint && (!statusFilter || statusFilter === createdComplaint.status)) {
        setComplaints((prev) => [createdComplaint, ...prev])
      } else {
        await fetchMyComplaints(statusFilter)
      }
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Failed to submit complaint.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar subtitle="Citizen Portal" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Submit Pollution Complaint Form */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
            <div className="border-b border-slate-200 pb-3.5">
              <h1 className="text-lg font-semibold text-slate-900">
                Report Lake Pollution
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                Submit on-site details and photo evidence for official review.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <AlertBanner
                variant="error"
                message={formError}
                onDismiss={() => setFormError('')}
              />
              <AlertBanner
                variant="success"
                message={formSuccess}
                onDismiss={() => setFormSuccess('')}
              />

              <div>
                <label
                  htmlFor="citizen-lake-select"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Lake Name <span className="text-red-600">*</span>
                </label>
                <SearchableLakeSelect
                  buttonId="citizen-lake-select"
                  selectedOption={selectedLakeOption}
                  customLakeName={customLakeName}
                  onSelectOption={setSelectedLakeOption}
                  onCustomLakeChange={setCustomLakeName}
                  disabled={submitting}
                />
              </div>

              <div>
                <label
                  htmlFor="complaint-category"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Pollution Category <span className="text-red-600">*</span>
                </label>
                <select
                  id="complaint-category"
                  value={category}
                  disabled={submitting}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:bg-slate-100"
                >
                  {COMPLAINT_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="complaint-location"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Specific Location / Landmark <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
                  <input
                    id="complaint-location"
                    type="text"
                    required
                    minLength={2}
                    maxLength={250}
                    disabled={submitting}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Bellandur South Inlet Gate, 12.9279° N, 77.6762° E"
                    className="w-full rounded-md border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="complaint-description"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Detailed Description <span className="text-red-600">*</span>
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {description.length}/2000
                  </span>
                </div>
                <textarea
                  id="complaint-description"
                  rows={4}
                  required
                  minLength={10}
                  maxLength={2000}
                  disabled={submitting}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what you observed (foam, sewage inflow, dumping, odor, dead fish, approximate spread)..."
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Photograph Evidence (Optional, max 5 MB)
                </label>

                <input
                  ref={fileInputRef}
                  id="complaint-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  disabled={submitting}
                  onChange={handleFileChange}
                  className="sr-only"
                />

                {!previewUrl ? (
                  <label
                    htmlFor="complaint-photo"
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-slate-400 hover:bg-slate-100 ${
                      submitting ? 'pointer-events-none opacity-60' : ''
                    }`}
                  >
                    <Camera className="h-6 w-6 text-slate-500" />
                    <span className="mt-2 text-sm font-medium text-slate-800">
                      Tap to upload or capture photo
                    </span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      JPEG, PNG, or WebP up to 5 MB
                    </span>
                  </label>
                ) : (
                  <div className="overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                    <img
                      src={previewUrl}
                      alt="Selected pollution evidence preview"
                      className="h-48 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2">
                      <span className="truncate text-xs font-medium text-slate-600">
                        {imageFile?.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <label
                          htmlFor="complaint-photo"
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Upload className="h-3 w-3" />
                          Replace
                        </label>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={clearSelectedFile}
                          className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </form>
          </section>

          {/* My Complaints Tracker */}
          <section className="space-y-4 lg:col-span-7">
            <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  My Submitted Complaints
                </h2>
                <p className="text-xs text-slate-600">
                  Track verification progress and official inspection remarks.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter my complaints by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  {COMPLAINT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => fetchMyComplaints(statusFilter)}
                  disabled={loadingList}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            <AlertBanner
              variant="error"
              message={listError}
              onDismiss={() => setListError('')}
            />

            {loadingList ? (
              <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                Loading your complaints...
              </div>
            ) : complaints.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  {statusFilter
                    ? `No ${statusFilter} complaints found`
                    : 'No complaints submitted yet'}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {statusFilter
                    ? 'Try switching the status filter to view all your reports.'
                    : 'Use the form to report lake pollution with location details and photo evidence.'}
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {complaints.map((complaint) => (
                  <article
                    key={complaint._id}
                    className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs"
                  >
                    <ComplaintImage
                      imageUrl={complaint.imageUrl}
                      alt={`${complaint.lakeName} evidence`}
                      className="h-44 w-full border-b border-slate-200 object-cover"
                    />

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-slate-900">
                          {complaint.lakeName}
                        </h3>
                        <StatusBadge status={complaint.status} />
                      </div>

                      <div className="mt-2 space-y-1 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{complaint.category}</span>
                        </div>
                        <div className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{complaint.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{formatDateTime(complaint.createdAt)}</span>
                        </div>
                      </div>

                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-700">
                        {complaint.description}
                      </p>

                      <div className="mt-auto space-y-2.5 pt-4">
                        <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                              <MessageSquareText className="h-3.5 w-3.5 text-slate-500" />
                              Official Remarks
                            </span>
                            {complaint.assignedTo?.name && (
                              <span className="text-[11px] font-medium text-slate-500">
                                Officer: {complaint.assignedTo.name}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-700">
                            {complaint.remarks?.trim()
                              ? complaint.remarks
                              : 'Awaiting official review and inspection notes.'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenDetails(complaint)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Full Details
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <ComplaintInspectionModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        canEdit={false}
      />
    </div>
  )
}
