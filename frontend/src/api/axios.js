import axios from 'axios'

export const TOKEN_STORAGE_KEY = 'lakeguard_token'
export const USER_STORAGE_KEY = 'lakeguard_user'
export const UNAUTHORIZED_EVENT = 'lakeguard:unauthorized'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

const apiClient = axios.create({
  baseURL: apiBaseUrl,
})

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(USER_STORAGE_KEY)
}

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const requestUrl = error?.config?.url || ''
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register')

    if (status === 401 && !isAuthAttempt) {
      clearStoredAuth()
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))

      const currentPath = window.location.pathname
      if (currentPath !== '/login' && currentPath !== '/register') {
        window.location.replace('/login')
      }
    }

    return Promise.reject(error)
  }
)

export default apiClient
