import { create } from 'zustand'
import api from '../services/api'

export const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('token'),
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const form = new URLSearchParams()
      form.append('username', email)
      form.append('password', password)
      const { data } = await api.post('/auth/token', form, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      })
      localStorage.setItem('token', data.access_token)
      set({ token: data.access_token, user: data.user, isLoading: false })
      return true
    } catch (e) {
      set({ error: e.response?.data?.detail || 'Invalid email or password', isLoading: false })
      return false
    }
  },

  fetchMe: async () => {
    try {
      const { data } = await api.get('/auth/me')
      set({ user: data })
    } catch {}
  },

  logout: () => {
    localStorage.removeItem('token')
    set({ user: null, token: null })
  },

  hasPermission: (perm) => {
    const user = get().user
    return user?.permissions?.includes(perm) ?? false
  },

  canAccess: (navItem) => {
    const user = get().user
    return user?.nav?.includes(navItem) ?? false
  },
}))
