import apiClient from './axios'

function buildCleanParams(params = {}) {
  const cleaned = {}
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      cleaned[key] = typeof value === 'string' ? value.trim() : value
    }
  })
  return cleaned
}

export const healthService = {
  async checkHealth() {
    const { data } = await apiClient.get('/health')
    return data
  },
}

export const authService = {
  async register({ name, email, password }) {
    const { data } = await apiClient.post('/auth/register', {
      name,
      email,
      password,
    })
    return data
  },

  async login({ email, password }) {
    const { data } = await apiClient.post('/auth/login', {
      email,
      password,
    })
    return data
  },

  async getMe() {
    const { data } = await apiClient.get('/auth/me')
    return data
  },
}

export const complaintService = {
  async createComplaint({ lakeName, category, description, location, imageFile }) {
    const formData = new FormData()
    formData.append('lakeName', lakeName)
    formData.append('category', category)
    formData.append('description', description)
    formData.append('location', location)
    if (imageFile) {
      formData.append('image', imageFile)
    }

    const { data } = await apiClient.post('/complaints', formData)
    return data
  },

  async getMyComplaints(params = {}, options = {}) {
    const { data } = await apiClient.get('/complaints/my', {
      params: buildCleanParams(params),
      signal: options.signal,
    })
    return data
  },

  async getAllComplaints(params = {}, options = {}) {
    const { data } = await apiClient.get('/complaints', {
      params: buildCleanParams(params),
      signal: options.signal,
    })
    return data
  },

  async getComplaintById(id, options = {}) {
    const { data } = await apiClient.get(`/complaints/${id}`, {
      signal: options.signal,
    })
    return data
  },

  async updateComplaintStatus(id, { status, remarks }) {
    const { data } = await apiClient.patch(`/complaints/${id}/status`, {
      status,
      remarks,
    })
    return data
  },

  async assignComplaint(id, assignedTo) {
    const { data } = await apiClient.patch(`/complaints/${id}/assign`, {
      assignedTo,
    })
    return data
  },
}

export const adminService = {
  async getStats() {
    const { data } = await apiClient.get('/admin/stats')
    return data
  },

  async getUsers(params = {}) {
    const { data } = await apiClient.get('/admin/users', {
      params: buildCleanParams(params),
    })
    return data
  },

  async updateUserRole(id, role) {
    const { data } = await apiClient.patch(`/admin/users/${id}/role`, {
      role,
    })
    return data
  },
}
