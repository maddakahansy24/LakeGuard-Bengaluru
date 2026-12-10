import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  TOKEN_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
  USER_STORAGE_KEY,
  clearStoredAuth,
} from '../api/axios'
import { authService } from '../api/services'

const AuthContext = createContext(null)

function normalizeUser(rawUser) {
  if (!rawUser) return null
  const id = rawUser._id || rawUser.id
  return {
    id,
    _id: id,
    name: rawUser.name,
    email: rawUser.email,
    role: rawUser.role,
    createdAt: rawUser.createdAt,
  }
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    return raw ? normalizeUser(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY))
  const [user, setUser] = useState(() => readStoredUser())
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)))
  const skipNextHydrationRef = useRef(false)

  const persistSession = useCallback((nextToken, nextUser) => {
    const normalized = normalizeUser(nextUser)
    skipNextHydrationRef.current = true
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken)
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(normalized))
    setToken(nextToken)
    setUser(normalized)
    setInitializing(false)
    return normalized
  }, [])

  const logout = useCallback(() => {
    clearStoredAuth()
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null)
      setUser(null)
    }
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [])

  useEffect(() => {
    let active = true

    const hydrateProfile = async () => {
      if (!token) {
        setInitializing(false)
        return
      }

      if (skipNextHydrationRef.current) {
        skipNextHydrationRef.current = false
        setInitializing(false)
        return
      }

      try {
        const response = await authService.getMe()
        if (!active) return
        const freshUser = normalizeUser(response?.data?.user)
        if (freshUser) {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(freshUser))
          setUser(freshUser)
        }
      } catch (err) {
        if (!active) return
        if (err?.response?.status === 401) {
          logout()
        }
      } finally {
        if (active) {
          setInitializing(false)
        }
      }
    }

    hydrateProfile()

    return () => {
      active = false
    }
  }, [token, logout])

  const login = useCallback(
    async (credentials) => {
      const response = await authService.login(credentials)
      const { token: nextToken, user: nextUser } = response.data
      return persistSession(nextToken, nextUser)
    },
    [persistSession]
  )

  const register = useCallback(
    async (payload) => {
      const response = await authService.register(payload)
      const { token: nextToken, user: nextUser } = response.data
      return persistSession(nextToken, nextUser)
    },
    [persistSession]
  )

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      initializing,
      login,
      register,
      logout,
    }),
    [token, user, initializing, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
