import { Lock, Mail } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AlertBanner from '../components/AlertBanner'
import AuthShell from '../components/AuthShell'
import { ROLE_ROUTES, getApiErrorMessage } from '../constants/lakeguard'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { isAuthenticated, user, initializing, login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!initializing && isAuthenticated && user) {
    return <Navigate to={ROLE_ROUTES[user.role] || '/citizen'} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.')
      return
    }

    setSubmitting(true)
    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
      })
      navigate(ROLE_ROUTES[loggedInUser.role] || '/citizen', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Sign in to your account"
      subtitle="Access your Citizen, Official, or Admin portal."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner
          variant="error"
          message={error}
          onDismiss={() => setError('')}
        />

        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              disabled={submitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-md border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:bg-slate-100"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              disabled={submitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-md border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:bg-slate-100"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>

        <p className="border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
          New to LakeGuard Bengaluru?{' '}
          <Link
            to="/register"
            className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900"
          >
            Create a citizen account
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
