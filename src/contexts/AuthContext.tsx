import React, { createContext, useContext, useState, useEffect } from 'react'
import { login as apiLogin, register as apiRegister, getMe, logout as apiLogout } from '../api/auth'
import type { User, LoginForm, RegisterForm } from '../types'
import toast from 'react-hot-toast'

interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (data: LoginForm) => Promise<void>
  demoLogin: () => Promise<void>
  register: (data: RegisterForm) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(localStorage.getItem('access_token'))
  const [isLoading, setIsLoading] = useState<boolean>(true)

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('access_token')
      if (storedToken) {
        try {
          const profile = await getMe()
          setUser(profile)
          setToken(storedToken)
        } catch {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          setUser(null)
          setToken(null)
        }
      }
      setIsLoading(false)
    }
    initAuth()
  }, [])

  const login = async (data: LoginForm) => {
    setIsLoading(true)
    try {
      const res = await apiLogin(data)
      localStorage.setItem('access_token', res.tokens?.access_token)
      localStorage.setItem('refresh_token', res.tokens?.refresh_token)
      setToken(res.tokens?.access_token)
      setUser(res.user)
      toast.success(`Welcome back, ${res.user?.full_name || res.user?.email}!`)
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Login failed. Please check your credentials.'
      toast.error(msg)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const demoLogin = async () => {
    return login({ email: 'demo@example.com', password: 'demo123' })
  }

  const register = async (data: RegisterForm) => {
    setIsLoading(true)
    try {
      const res = await apiRegister(data)
      localStorage.setItem('access_token', res.tokens?.access_token)
      localStorage.setItem('refresh_token', res.tokens?.refresh_token)
      setToken(res.tokens?.access_token)
      setUser(res.user)
      toast.success('Registration successful!')
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Registration failed.'
      toast.error(msg)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    apiLogout()
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    setUser(null)
    setToken(null)
    toast.success('Signed out successfully.')
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user,
        login,
        demoLogin,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuthContext() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuthContext must be used within an AuthProvider')
  }
  return ctx
}
