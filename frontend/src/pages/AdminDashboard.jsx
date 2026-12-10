import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { adminService, complaintService } from '../api/services'
import AlertBanner from '../components/AlertBanner'
import ComplaintImage from '../components/ComplaintImage'
import ComplaintInspectionModal from '../components/ComplaintInspectionModal'
import Navbar from '../components/Navbar'
import { RoleBadge, StatusBadge } from '../components/StatusBadge'
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  ROLE_LABELS,
  USER_ROLES,
  formatDateTime,
  getApiErrorMessage,
} from '../constants/lakeguard'
import { useAuth } from '../context/AuthContext'

export default function AdminDashboard() {
  const { user: currentUser } = useAuth()

  const [stats, setStats] = useState(null)
  const [complaints, setComplaints] = useState([])
  const [users, setUsers] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bannerSuccess, setBannerSuccess] = useState('')

  const [complaintStatusFilter, setComplaintStatusFilter] = useState('')
  const [complaintAssignmentFilter, setComplaintAssignmentFilter] = useState('')
  const [complaintLakeSearch, setComplaintLakeSearch] = useState('')

  const [userRoleFilter, setUserRoleFilter] = useState('')
  const [userSearch, setUserSearch] = useState('')

  const [assigningId, setAssigningId] = useState(null)
  const [updatingRoleId, setUpdatingRoleId] = useState(null)
  const [selectedComplaint, setSelectedComplaint] = useState(null)

  const loadDashboardData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [statsRes, complaintsRes, usersRes] = await Promise.all([
        adminService.getStats(),
        complaintService.getAllComplaints(),
        adminService.getUsers(),
      ])
      setStats(statsRes?.data || null)
      setComplaints(complaintsRes?.data?.complaints || [])
      setUsers(usersRes?.data?.users || [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load administrator dashboard.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  const officials = useMemo(
    () => users.filter((u) => u.role === 'official'),
    [users]
  )

  const filteredComplaints = useMemo(() => {
    return complaints.filter((item) => {
      if (complaintStatusFilter && item.status !== complaintStatusFilter) {
        return false
      }
      if (complaintAssignmentFilter === 'unassigned' && item.assignedTo) {
        return false
      }
      if (
        complaintAssignmentFilter &&
        complaintAssignmentFilter !== 'unassigned' &&
        item.assignedTo?._id !== complaintAssignmentFilter
      ) {
        return false
      }
      if (
        complaintLakeSearch.trim() &&
        !item.lakeName.toLowerCase().includes(complaintLakeSearch.trim().toLowerCase())
      ) {
        return false
      }
      return true
    })
  }, [complaints, complaintStatusFilter, complaintAssignmentFilter, complaintLakeSearch])

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase()
    return users.filter((u) => {
      if (userRoleFilter && u.role !== userRoleFilter) {
        return false
      }
      if (
        query &&
        !u.name.toLowerCase().includes(query) &&
        !u.email.toLowerCase().includes(query)
      ) {
        return false
      }
      return true
    })
  }, [users, userRoleFilter, userSearch])

  const refreshStatsQuietly = useCallback(async () => {
    try {
      const statsRes = await adminService.getStats()
      if (statsRes?.data) {
        setStats(statsRes.data)
      }
    } catch {
      // Keep existing stats visible if background stats refresh fails
    }
  }, [])

  const handleAssignOfficial = async (complaintId, officialId) => {
    if (!officialId) return
    setError('')
    setBannerSuccess('')
    setAssigningId(complaintId)
    try {
      const response = await complaintService.assignComplaint(complaintId, officialId)
      const updated = response?.data?.complaint
      if (updated) {
        setComplaints((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item))
        )
      }
      setBannerSuccess('Complaint assignment updated.')
      void refreshStatsQuietly()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to assign complaint.'))
    } finally {
      setAssigningId(null)
    }
  }

  const handleRoleChange = async (account, nextRole) => {
    if (!account || account.role === nextRole) return
    const confirmed = window.confirm(
      `Change ${account.name}'s role from ${ROLE_LABELS[account.role] || account.role} to ${ROLE_LABELS[nextRole] || nextRole}?`
    )
    if (!confirmed) return

    setError('')
    setBannerSuccess('')
    setUpdatingRoleId(account._id)
    try {
      const response = await adminService.updateUserRole(account._id, nextRole)
      const updatedUser = response?.data?.user
      if (updatedUser) {
        setUsers((prev) =>
          prev.map((item) => (item._id === updatedUser._id ? updatedUser : item))
        )
      }
      setBannerSuccess(`Updated ${updatedUser?.name || account.name} role to ${ROLE_LABELS[nextRole]}.`)
      void refreshStatsQuietly()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update user role.'))
    } finally {
      setUpdatingRoleId(null)
    }
  }

  const handleSaveStatusFromModal = async (complaintId, payload) => {
    const response = await complaintService.updateComplaintStatus(complaintId, payload)
    const updated = response?.data?.complaint
    if (updated) {
      setComplaints((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      )
    }
    setBannerSuccess('Complaint status and remarks updated.')
    void refreshStatsQuietly()
  }

  const totalComplaints = stats?.totalComplaints ?? 0
  const pendingCount = stats?.complaintsByStatus?.Pending ?? 0
  const inProgressCount = stats?.complaintsByStatus?.['In Progress'] ?? 0
  const resolvedCount = stats?.complaintsByStatus?.Resolved ?? 0
  const totalUsersCount = stats?.totalUsers ?? users.length
  const categoryBreakdown = useMemo(
    () =>
      COMPLAINT_CATEGORIES.map((category) => ({
        category,
        count: stats?.complaintsByCategory?.[category] ?? 0,
      })),
    [stats]
  )
  const topLakes = stats?.complaintsByLake || []

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar subtitle="Admin Operations" />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Platform Operations &amp; Governance
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Monitor lake complaint metrics, assign field officials, and manage user access roles.
            </p>
          </div>
          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 self-start rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>

        <AlertBanner
          variant="error"
          message={error}
          onDismiss={() => setError('')}
        />
        <AlertBanner
          variant="success"
          message={bannerSuccess}
          onDismiss={() => setBannerSuccess('')}
        />

        {/* Top KPI Row */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Total Complaints</span>
              <ClipboardList className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? '—' : totalComplaints}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {loading ? '' : `${stats?.unassignedComplaints ?? 0} awaiting assignment`}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-amber-700">
              <span>Pending</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? '—' : pendingCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Awaiting initial triage</p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-blue-700">
              <span>In Progress</span>
              <Loader2 className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? '—' : inProgressCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Under official inspection</p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <span>Resolved</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? '—' : resolvedCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Closed with remarks</p>
          </div>
        </section>

        {/* Platform Analytics Breakdown */}
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <BarChart3 className="h-4 w-4 text-slate-500" />
              Complaints by Category
            </h2>
            <div className="mt-3 space-y-2">
              {categoryBreakdown.map(({ category, count }) => {
                const widthPct = totalComplaints > 0 ? Math.round((count / totalComplaints) * 100) : 0
                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-700">{category}</span>
                      <span className="ml-2 font-semibold text-slate-900">
                        {loading ? '—' : count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-slate-800 transition-all"
                        style={{ width: `${loading ? 0 : widthPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <MapPin className="h-4 w-4 text-slate-500" />
              Top Reported Lakes
            </h2>
            {loading ? (
              <p className="mt-4 text-xs text-slate-500">Loading lake metrics...</p>
            ) : topLakes.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No lake complaints recorded yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {topLakes.slice(0, 6).map((item) => (
                  <li
                    key={item.lakeName}
                    className="flex items-center justify-between py-2 text-xs first:pt-0 last:pb-0"
                  >
                    <span className="truncate font-medium text-slate-700">{item.lakeName}</span>
                    <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-900">
                      {item.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <Users className="h-4 w-4 text-slate-500" />
              Registered Accounts ({loading ? '—' : totalUsersCount})
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {USER_ROLES.map((role) => (
                <div
                  key={role}
                  className="rounded-md border border-slate-200 bg-slate-50 p-3 text-center"
                >
                  <p className="text-lg font-bold text-slate-900">
                    {loading ? '—' : (stats?.usersByRole?.[role] ?? 0)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                    {ROLE_LABELS[role]}s
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Live role distribution across Citizen, Official, and Admin accounts.
            </p>
          </div>
        </section>

        {/* Complaint Assignment Panel */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <UserCheck className="h-4 w-4 text-slate-600" />
                Complaint Assignment Panel
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Assign or reassign complaints to registered lake officials ({officials.length} official{officials.length === 1 ? '' : 's'} active).
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={complaintLakeSearch}
                  onChange={(e) => setComplaintLakeSearch(e.target.value)}
                  placeholder="Search lake..."
                  className="w-full rounded-md border border-slate-300 bg-white py-1.5 pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter complaints by status"
                value={complaintStatusFilter}
                onChange={(e) => setComplaintStatusFilter(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="">All Statuses</option>
                {COMPLAINT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter complaints by assignee"
                value={complaintAssignmentFilter}
                onChange={(e) => setComplaintAssignmentFilter(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="">All Assignees</option>
                <option value="unassigned">Unassigned Only</option>
                {officials.map((official) => (
                  <option key={official._id} value={official._id}>
                    {official.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-600">
              Loading complaints...
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No complaints match your assignment filters.
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Photo</th>
                      <th className="px-4 py-3">Lake &amp; Location</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Reporter</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Assign Official</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {filteredComplaints.map((complaint) => {
                      const currentAssigneeId = complaint.assignedTo?._id || ''
                      const assigneeMissingFromOfficials =
                        Boolean(currentAssigneeId) &&
                        !officials.some((official) => official._id === currentAssigneeId)
                      const isAssigning = assigningId === complaint._id

                      return (
                        <tr key={complaint._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <ComplaintImage
                              imageUrl={complaint.imageUrl}
                              alt={complaint.lakeName}
                              compact
                              className="h-11 w-14 rounded border border-slate-200 object-cover"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">
                              {complaint.lakeName}
                            </div>
                            <div className="max-w-[200px] truncate text-xs text-slate-500">
                              {complaint.location}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {complaint.category}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="font-medium text-slate-800">
                              {complaint.citizen?.name || 'Citizen'}
                            </div>
                            <div className="text-slate-500">
                              {formatDateTime(complaint.createdAt)}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={complaint.status} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`Assign official for ${complaint.lakeName}`}
                                value={currentAssigneeId}
                                disabled={isAssigning || officials.length === 0}
                                onChange={(e) =>
                                  handleAssignOfficial(complaint._id, e.target.value)
                                }
                                className="w-44 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
                              >
                                <option value="" disabled>
                                  {officials.length === 0
                                    ? 'No officials available'
                                    : 'Select official...'}
                                </option>
                                {assigneeMissingFromOfficials && (
                                  <option value={currentAssigneeId} disabled>
                                    {complaint.assignedTo?.name || 'Former official'} (inactive role)
                                  </option>
                                )}
                                {officials.map((official) => (
                                  <option key={official._id} value={official._id}>
                                    {official.name}
                                  </option>
                                ))}
                              </select>
                              {isAssigning && (
                                <span className="text-xs text-slate-500">Saving...</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedComplaint(complaint)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View for Complaint Assignment */}
              <div className="divide-y divide-slate-200 md:hidden">
                {filteredComplaints.map((complaint) => {
                  const currentAssigneeId = complaint.assignedTo?._id || ''
                  const assigneeMissingFromOfficials =
                    Boolean(currentAssigneeId) &&
                    !officials.some((official) => official._id === currentAssigneeId)
                  const isAssigning = assigningId === complaint._id

                  return (
                    <div key={complaint._id} className="space-y-3 p-4">
                      <div className="flex items-start gap-3">
                        <ComplaintImage
                          imageUrl={complaint.imageUrl}
                          alt={complaint.lakeName}
                          compact
                          className="h-14 w-18 shrink-0 rounded border border-slate-200 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {complaint.lakeName}
                            </p>
                            <StatusBadge status={complaint.status} />
                          </div>
                          <p className="mt-0.5 text-xs text-slate-700">{complaint.category}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {complaint.location}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {complaint.citizen?.name || 'Citizen'} · {formatDateTime(complaint.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Assign official for ${complaint.lakeName}`}
                          value={currentAssigneeId}
                          disabled={isAssigning || officials.length === 0}
                          onChange={(e) =>
                            handleAssignOfficial(complaint._id, e.target.value)
                          }
                          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
                        >
                          <option value="" disabled>
                            {officials.length === 0
                              ? 'No officials available'
                              : 'Select official...'}
                          </option>
                          {assigneeMissingFromOfficials && (
                            <option value={currentAssigneeId} disabled>
                              {complaint.assignedTo?.name || 'Former official'} (inactive role)
                            </option>
                          )}
                          {officials.map((official) => (
                            <option key={official._id} value={official._id}>
                              {official.name}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => setSelectedComplaint(complaint)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </section>

        {/* User & Role Management Table */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Users className="h-4 w-4 text-slate-600" />
                User &amp; Role Management
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Promote citizens to officials or administrators ({stats?.totalUsers ?? users.length} total accounts).
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="rounded-md border border-slate-300 bg-white py-1.5 pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter users by role"
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="">All Roles</option>
                {USER_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-600">
              Loading users...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No user accounts match your search or role filter.
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Joined</th>
                      <th className="px-4 py-3">Current Role</th>
                      <th className="px-4 py-3">Change Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {filteredUsers.map((account) => {
                      const isSelf = account._id === currentUser?.id
                      const isUpdating = updatingRoleId === account._id

                      return (
                        <tr key={account._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {account.name}
                            {isSelf && (
                              <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                                You
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {account.email}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                            {formatDateTime(account.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <RoleBadge role={account.role} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`Update role for ${account.name}`}
                                value={account.role}
                                disabled={isUpdating || isSelf}
                                onChange={(e) =>
                                  handleRoleChange(account, e.target.value)
                                }
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
                              >
                                {USER_ROLES.map((role) => (
                                  <option key={role} value={role}>
                                    {ROLE_LABELS[role]}
                                  </option>
                                ))}
                              </select>
                              {isSelf && (
                                <span className="text-[11px] text-slate-400">
                                  Self-demotion locked
                                </span>
                              )}
                              {isUpdating && (
                                <span className="text-xs text-slate-500">Saving...</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View for User Management */}
              <div className="divide-y divide-slate-200 md:hidden">
                {filteredUsers.map((account) => {
                  const isSelf = account._id === currentUser?.id
                  const isUpdating = updatingRoleId === account._id

                  return (
                    <div key={account._id} className="space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {account.name}
                            {isSelf && (
                              <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                                You
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-slate-600">{account.email}</p>
                        </div>
                        <RoleBadge role={account.role} />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400">
                          Joined {formatDateTime(account.createdAt)}
                        </span>
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Update role for ${account.name}`}
                            value={account.role}
                            disabled={isUpdating || isSelf}
                            onChange={(e) =>
                              handleRoleChange(account, e.target.value)
                            }
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
                          >
                            {USER_ROLES.map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABELS[role]}
                              </option>
                            ))}
                          </select>
                          {isUpdating && (
                            <span className="text-xs text-slate-500">Saving...</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </section>
      </main>

      <ComplaintInspectionModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        onSaveStatus={handleSaveStatusFromModal}
        currentUserId={currentUser?.id}
        currentUserRole={currentUser?.role}
      />
    </div>
  )
}
