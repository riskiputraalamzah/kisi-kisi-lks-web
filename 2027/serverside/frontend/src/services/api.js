import axios from 'axios'

const tokenKey = 'kantinku.token'
export const sessionExpiredEvent = 'kantinku:session-expired'
export const getToken = () => sessionStorage.getItem(tokenKey)
export const saveToken = (token) => sessionStorage.setItem(tokenKey, token)
export const clearToken = () => sessionStorage.removeItem(tokenKey)

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: { Accept: 'application/json' },
  timeout: 12000,
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token && !config.skipAuth) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(undefined, (error) => {
  const token = getToken()
  if (token && error.response?.status === 401 && error.config?.headers?.Authorization === `Bearer ${token}`) {
    clearToken()
    window.dispatchEvent(new Event(sessionExpiredEvent))
  }
  return Promise.reject(error)
})

export function errorMessage(error) {
  const body = error.response?.data
  if (error.response?.status >= 500) return 'Server sedang bermasalah. Coba lagi.'
  if (error.response?.status === 429) return 'Terlalu banyak permintaan. Coba lagi sebentar.'
  return Object.values(body?.errors ?? {}).flat()[0] || body?.message || 'API tidak dapat dihubungi. Periksa koneksi lalu coba lagi.'
}
