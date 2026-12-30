// Answers live in a private Google Sheet; this address is its Apps Script web app
const API = 'https://script.google.com/macros/s/AKfycbxv6fCbtkDrQVYsQy-H55je1xonvccGZSH_1fq47CaepYwApDt2OTSmApc4yw--kLgYUA/exec'
async function call(fn, args) {
  let j = null
  try { j = await (await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, args }) })).json() } catch {}
  if (!j?.ok) throw new Error(j?.message || 'משהו השתבש. נסה/י שוב בעוד רגע.')
  return j.data
}
export const submitProfile = p => call('submit_profile', p)
export const getProfile = id => call('get_profile', { id })
export const findMyProfile = p => call('find_my_profile', p)
export const dashboardRows = code => call('dashboard_rows', { code })
export const dashboardPeople = () => call('dashboard_people', {})
export const dashboardStats = p => call('dashboard_stats', p)
