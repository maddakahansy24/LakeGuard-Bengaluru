import {
  ClipboardList,
  Eye,
  Filter,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { complaintService } from '../api/services'
import AlertBanner from '../components/AlertBanner'
import ComplaintImage from '../components/ComplaintImage'
import ComplaintInspectionModal from '../components/ComplaintInspectionModal'
import Navbar from '../components/Navbar'
import { StatusBadge } from '../components/StatusBadge'
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  formatDateTime,
  getApiErrorMessage,
} from '../constants/lakeguard'
import { useAuth } from '../context/AuthContext'

export default function OfficialDashboard() {
  const { user } = useAuth()

  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [lakeSearch, setLakeSearch] = useState('')
  const [assignedToMe, setAssignedToMe] = useState(false)

  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')

  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const activeRequestRef = useRef(null)

  const fetchComplaints = useCallback(async () => {
    if (activeRequestRef.current) {
      activeRequestRef.current.abort()
    }
    const controller = new AbortController()
    activeRequestRef.current = controller

    setLoading(true)
    setError('')
    try {
      const params = {
        status: statusFilter,
        category: categoryFilter,
        lakeName: lakeSearch,
      }
      if (assignedToMe) {
        params.assignedToMe = 'true'
      }

      const response = await complaintService.getAllComplaints(params, {
        signal: controller.signal,
      })
      if (activeRequestRef.current !== controller) return
      setComplaints(response?.data?.complaints || [])
    } catch (err) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError') {
        return
      }
      if (activeRequestRef.current !== controller) return
      setError(getApiErrorMessage(err, 'Failed to fetch complaints queue.'))
    } finally {
      if (activeRequestRef.current === controller) {
        setLoading(false)
      }
    }
  }, [statusFilter, categoryFilter, lakeSearch, assignedToMe])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchComplaints()
    }, 200)
    return () => {
      clearTimeout(timer)
      if (activeRequestRef.current) {
        activeRequestRef.current.abort()
      }
    }
  }, [fetchComplaints])

  const handleResetFilters = () => {
    setStatusFilter('')
    setCategoryFilter('')
    setLakeSearch('')
    setAssignedToMe(false)
  }

  const handleSaveStatus = async (complaintId, payload) => {
    const response = await complaintService.updateComplaintStatus(complaintId, payload)
    const updated = response?.data?.complaint
    if (updated) {
      if (statusFilter && updated.status !== statusFilter) {
        setComplaints((prev) => prev.filter((item) => item._id !== updated._id))
      } else {
        setComplaints((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item))
        )
      }
    }
    setActionMessage('Complaint status and official remarks updated.')
  }

  const hasFilters = Boolean(statusFilter || categoryFilter || lakeSearch.trim() || assignedToMe)

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar subtitle="Official Triage Console" />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Complaint Inspection &amp; Triage Queue
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Review assigned and unassigned citizen reports, inspect photo evidence, and update resolution status.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchComplaints}
            disabled={loading}
            className="inline-flex items-center gap-1.5 self-start rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Queue
          </button>
        </div>

        {/* Filter & Search Bar */}
        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="grid gap-3 md:grid-cols-12 md:items-end">
            <div className="md:col-span-4">
              <label
                htmlFor="official-lake-search"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Lake Name
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  id="official-lake-search"
                  type="text"
                  value={lakeSearch}
                  onChange={(e) => setLakeSearch(e.target.value)}
                  placeholder="Filter by lake (e.g., Bellandur)..."
                  className="w-full rounded-md border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="official-status-filter"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Status
              </label>
              <select
                id="official-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="">All Statuses</option>
                {COMPLAINT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="official-category-filter"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Category
              </label>
              <select
                id="official-category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="">All Categories</option>
                {COMPLAINT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 md:col-span-2 md:justify-end">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={assignedToMe}
                  onChange={(e) => setAssignedToMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span>Mine Only</span>
              </label>

              {hasFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  title="Clear all filters"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>
        </section>

        <AlertBanner
          variant="error"
          message={error}
          onDismiss={() => setError('')}
        />
        <AlertBanner
          variant="success"
          message={actionMessage}
          onDismiss={() => setActionMessage('')}
        />

        {/* Triage Table / Empty State */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5" />
              {loading
                ? 'Loading complaints...'
                : `${complaints.length} complaint${complaints.length === 1 ? '' : 's'} shown`}
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-600">
              Fetching complaint records...
            </div>
          ) : complaints.length === 0 ? (
            <div className="p-12 text-center">
              <ClipboardList className="mx-auto h-8 w-8 text-slate-400" />
              <h2 className="mt-3 text-sm font-semibold text-slate-900">
                No complaints match the current filters
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {hasFilters
                  ? 'Clear or broaden your status, category, or lake filters.'
                  : 'No complaints are currently available in your triage queue.'}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Evidence</th>
                      <th className="px-4 py-3">Lake &amp; Location</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Citizen</th>
                      <th className="px-4 py-3">Assignment</th>
                      <th className="px-4 py-3">Submitted</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {complaints.map((complaint) => (
                      <tr
                        key={complaint._id}
                        onClick={() => setSelectedComplaint(complaint)}
                        className="cursor-pointer transition hover:bg-slate-50"
                      >
                        <td className="px-4 py-3">
                          <ComplaintImage
                            imageUrl={complaint.imageUrl}
                            alt={complaint.lakeName}
                            compact
                            className="h-12 w-16 rounded border border-slate-200 object-cover"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">
                            {complaint.lakeName}
                          </div>
                          <div className="max-w-[220px] truncate text-xs text-slate-500">
                            {complaint.location}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {complaint.category}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800">
                            {complaint.citizen?.name || 'Citizen'}
                          </div>
                          <div className="text-xs text-slate-500">
                            {complaint.citizen?.email || ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {complaint.assignedTo ? (
                            <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-medium text-slate-800">
                              {complaint.assignedTo.name}
                            </span>
                          ) : (
                            <span className="text-slate-400">Unassigned</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {formatDateTime(complaint.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={complaint.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedComplaint(complaint)
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="divide-y divide-slate-200 md:hidden">
                {complaints.map((complaint) => (
                  <button
                    key={complaint._id}
                    type="button"
                    onClick={() => setSelectedComplaint(complaint)}
                    className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-slate-50"
                  >
                    <ComplaintImage
                      imageUrl={complaint.imageUrl}
                      alt={complaint.lakeName}
                      compact
                      className="h-16 w-20 shrink-0 rounded border border-slate-200 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {complaint.lakeName}
                        </p>
                        <StatusBadge status={complaint.status} />
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-slate-700">
                        {complaint.category}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {complaint.location}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatDateTime(complaint.createdAt)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      <ComplaintInspectionModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        onSaveStatus={handleSaveStatus}
        currentUserId={user?.id}
        currentUserRole={user?.role}
      />
    </div>
  )
}
