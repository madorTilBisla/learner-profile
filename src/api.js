const URL_ = 'https://vpluyvoetuydzyrhxfxj.supabase.co', KEY = 'sb_publishable_obBKRCLZtFNrX0AK1bWyYw_iixLmF_c' // public key: tables are reachable only through the server functions
async function rpc(fn, body) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => null)
  if (!r.ok) throw new Error(j?.code === 'P0001' ? j.message : 'משהו השתבש. נסה/י שוב בעוד רגע.')
  return j
}
export const submitProfile = p => rpc('submit_profile', { p })
export const getProfile = id => rpc('get_profile', { p_id: id })
export const findMyProfile = p => rpc('find_my_profile', { p })
export const dashboardRows = code => rpc('dashboard_rows', { p_code: code })
export const setDashboardCode = (setup, code) => rpc('set_dashboard_code', { p_setup: setup, p_code: code })
export const dashboardStats = p => rpc('dashboard_stats', { p })
