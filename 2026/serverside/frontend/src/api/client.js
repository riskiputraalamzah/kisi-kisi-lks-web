import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '')
if (!baseURL) throw new Error('Set VITE_API_BASE_URL in the frontend .env file.')

export const api = axios.create({
  baseURL,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
  timeout: 15000,
})

export function prepareSession() {
  const url = new URL('../sanctum/csrf-cookie', baseURL + '/')
  return api.get(url.href)
}

export function errorMessage(error) {
  if (error.response?.status === 419) return 'Your session expired. Please log in again.'
  return error.response?.data?.message || 'Could not connect to the server. Please try again.'
}
