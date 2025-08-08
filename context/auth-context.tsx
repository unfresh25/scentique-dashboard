"use client"

import React, { createContext, useContext, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  email: string
  name: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  const isAuthenticated = user !== null

  useEffect(() => {
    checkAuthStatus()
  }, [])

  const checkAuthStatus = async () => {
    try {
      const isLoggedIn = localStorage.getItem("isLoggedIn") === "true"
      
      if (isLoggedIn) {
        const response = await fetch('/api/verify-session', {
          credentials: 'include'
        })
        
        if (response.ok) {
          const userData = await response.json()
          setUser(userData)
        } else {
          localStorage.removeItem("isLoggedIn")
          localStorage.removeItem("userData")
        }
      }
    } catch (error) {
      console.error('Error checking auth status:', error)
      localStorage.removeItem("isLoggedIn")
      localStorage.removeItem("userData")
    } finally {
      setIsLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        body: JSON.stringify({ username: email, password }),
        headers: { "Content-Type": "application/json" },
        credentials: 'include'
      })

      const data = await response.json()

      if (response.ok && data.success) {
        localStorage.setItem("isLoggedIn", "true")
        
        const userData = data.user
        localStorage.setItem("userData", JSON.stringify(userData))
        setUser(userData)
        
        return { success: true }
      } else {
        return { 
          success: false, 
          error: data.message || "Credenciales incorrectas" 
        }
      }
    } catch (error) {
      console.error('Login error:', error)
      return { success: false, error: "Error de conexión" }
    }
  }

  const logout = async () => {
    try {
      await fetch('/api/logout', { 
        method: 'POST',
        credentials: 'include'
      })
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem("isLoggedIn")
      localStorage.removeItem("userData")
      setUser(null)
      router.push('/login')
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoading,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  )
}