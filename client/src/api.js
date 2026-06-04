// Thin fetch wrapper around the backend API.
// VITE_API_BASE lets a static (GitHub Pages) build point at a remote server
// (e.g. the Pi's Tailscale Funnel URL). Empty = same-origin (dev / Pi-served).
// VITE_WRITE_KEY, if set, is sent on writes so only our build can post stats.
const API_BASE = (import.meta.env.VITE_API_BASE || '') + '/api'
const WRITE_KEY = import.meta.env.VITE_WRITE_KEY || ''

async function request(method, url, body) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (WRITE_KEY && method !== 'GET') headers['x-lq-key'] = WRITE_KEY
  const res = await fetch(API_BASE + url, {
    method,
    headers: Object.keys(headers).length ? headers : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}))
    throw new Error(msg.error || res.statusText)
  }
  return res.json()
}

export const api = {
  listStudents: () => request('GET', '/students'),
  createStudent: (name) => request('POST', '/students', { name }),
  progress: (id) => request('GET', `/students/${id}/progress`),
  dashboard: (id) => request('GET', `/students/${id}/dashboard`),
  saveSession: (payload) => request('POST', '/sessions', payload),
}
