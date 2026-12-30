import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Lightbulb, Lock, Search, Target, TrendingDown, TrendingUp, Users } from 'lucide-react'
import { ALL_IDS, BATTERIES, COURSES, DOMAINS, DOME, ROLES, SECONDARY, WEAPONS, canView, computeScores, groupStats } from './data'
import { STYLE } from './domainStyle'
import { dashboardRows, setDashboardCode } from './api'
import { Button, Input, MultiSelect, Select, Shell, Skeleton, Tag, navigate, useLocation, useRole } from './ui'
const ALL = '__all', CODE = 'lp-dash-code'
const getCode = () => { try { return sessionStorage.getItem(CODE) } catch { return null } }
const saveCode = c => { try { c ? sessionStorage.setItem(CODE, c) : sessionStorage.removeItem(CODE) } catch {} }
const level = v => v == null ? null : v >= 3.7 ? 'גבוה' : v >= 2.7 ? 'בינוני' : 'נמוך'

const Card = ({ icon: Icon, title, children }) => <div className="rounded-2xl border border-border bg-card p-5 shadow-md"><div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground"><Icon className="h-4 w-4" />{title}</div><div className="space-y-1.5">{children}</div></div>
function Chip({ id, name, small }) { const s = STYLE[id], Icon = s.icon; return <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold text-white ${small ? 'px-2 py-0.5 text-xs' : 'px-3 py-1'}`} style={{ background: s.color }}><Icon className={small ? 'h-3 w-3' : 'h-4 w-4'} />{name}</span> }
function Snapshot({ d }) {
  const s = d.domains.filter(x => x.mean != null).sort((a, b) => b.mean - a.mean), top = s.slice(0, 2), low = s.slice(-2).reverse()
  const chance = d.exposure.filter(x => x.benefit != null && x.mean != null && x.benefit >= 3.3 && x.mean < 3)
  const box = 'rounded-2xl border border-border bg-card p-5 shadow-md'
  return <div className="mt-6 space-y-6">
    <div className="grid gap-4 md:grid-cols-3"><Card icon={Users} title="כמה מילאו"><div className="text-5xl font-bold text-primary">{d.n}</div><div className="text-sm text-muted-foreground">חניכים ואנשי סגל</div></Card><Card icon={TrendingUp} title="הקבוצה חזקה ב...">{top.map(x => <Chip key={x.id} {...x} />)}</Card><Card icon={TrendingDown} title="פחות בולט בקבוצה">{low.map(x => <div key={x.id} className="text-lg font-semibold text-muted-foreground">{x.name}</div>)}</Card></div>
    <section className={box}><h3 className="mb-4 flex items-center gap-2 font-bold"><Lightbulb className="h-5 w-5 text-primary" /> מה זה אומר להכשרה שלך</h3><ul className="space-y-3">{top.map(x => <li key={x.id} className="rounded-xl p-4" style={{ background: `${STYLE[x.id].color}14` }}><div className="font-semibold" style={{ color: STYLE[x.id].color }}>רוב הקבוצה לומדת טוב דרך תחום ה{x.name}</div><div className="mt-1 text-sm">כדאי לשלב בשיעורים: {STYLE[x.id].tips.slice(0, 2).join(' · ')}</div></li>)}
      {chance.length > 0 && <li className="rounded-xl bg-secondary p-4 text-sm"><b>הזדמנות:</b> החניכים מעריכים את {chance.map(x => x.format).join(', ')} — אבל כמעט לא נחשפים לזה. שווה לנסות.</li>}
      {low[0] && <li className="rounded-xl bg-muted p-4 text-sm">תחום ה<b>{low[0].name}</b> פחות בולט — אל תבנה/י עליו שיעורים מרכזיים, אבל אפשר לגוון איתו.</li>}</ul></section>
    <section className={box}><h3 className="mb-4 font-bold">כל 8 התחומים במבט אחד</h3><div className="grid gap-2 sm:grid-cols-2">{s.map(x => <div key={x.id} className="flex items-center gap-3"><span className="w-32 shrink-0 text-sm">{x.name}</span><div className="h-3 flex-1 rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${(x.mean - 1) / 4 * 100}%`, background: STYLE[x.id].color }} /></div><span className="w-14 text-xs text-muted-foreground">{level(x.mean)}</span></div>)}</div></section>
    {d.byCourse.length > 1 && <section className={box}><h3 className="mb-4 flex items-center gap-2 font-bold"><Target className="h-5 w-5 text-primary" /> החוזקה של כל הכשרה</h3><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{d.byCourse.map(g => { const t = DOMAINS.filter(x => g.domains[x.id] != null).sort((a, b) => g.domains[b.id] - g.domains[a.id])[0]; return <div key={g.group} className="rounded-xl border border-border p-4"><div className="text-2xl font-bold">{g.group}</div><div className="text-xs text-muted-foreground">{g.n} משיבים</div>{t ? <div className="mt-2"><Chip id={t.id} name={t.name} small /></div> : <div className="mt-2 text-xs">אין נתונים</div>}</div> })}</div></section>}
  </div>
}
// Filters: course, cohort, weapon system, then batteries (Iron Dome only)
function useFilters() {
  const q = new URLSearchParams(useLocation().split('?')[1] ?? ''), get = k => q.get(k) || undefined
  const f = { course: get('course'), cohort: get('cohort'), weaponSystem: get('weaponSystem'), batteries: get('weaponSystem') === DOME ? q.getAll('battery').filter(b => BATTERIES.includes(b)) : [], role: get('role') }
  const set = (k, v) => { const n = { ...f, [k]: v === ALL ? undefined : v }; if (k === 'course') n.cohort = undefined; if (k === 'weaponSystem' && v !== DOME) n.batteries = []; const p = new URLSearchParams(); for (const x of ['course', 'cohort', 'weaponSystem', 'role']) if (n[x]) p.set(x, n[x]); n.batteries.forEach(b => p.append('battery', b)); navigate('/dashboard' + (p.size ? '?' + p : '')) }
  return [f, set]
}
const match = (r, f) => (!f.course || r.course === f.course) && (!f.cohort || r.cohort === f.cohort) && (!f.weaponSystem || r.weaponSystem === f.weaponSystem) && (!f.batteries.length || f.batteries.includes(r.battery))
const uniq = a => [...new Set(a.filter(Boolean))]
function Respondents({ rows, f, set, cohorts }) {
  const [first, setFirst] = useState(''), [last, setLast] = useState(''), has = (a, b) => a.toLowerCase().includes(b.trim().toLowerCase())
  const list = rows.filter(r => match(r, f) && has(r.firstName, first) && has(r.lastName, last)), dome = f.weaponSystem === DOME
  const find = (ph, v, on) => <div className="relative"><Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pr-9" aria-label={ph} placeholder={ph} value={v} onChange={e => on(e.target.value)} /></div>
  const th = 'text-right font-normal'
  return <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-md"><div className="mb-4 flex items-center gap-2"><Users className="h-5 w-5 text-primary" /><h2 className="font-display text-2xl">חיילים שמילאו</h2><span className="text-sm text-muted-foreground">({list.length} מתוך {rows.length})</span></div>
    <div className={`grid gap-2 ${dome ? 'sm:grid-cols-6' : 'sm:grid-cols-5'}`}><Select label="הכשרה" value={f.course ?? ALL} onChange={v => set('course', v)} options={[[ALL, 'כל ההכשרות'], ...COURSES]} /><Select label="מחזור" value={f.cohort ?? ALL} onChange={v => set('cohort', v)} options={[[ALL, 'כל המחזורים'], ...cohorts.map(c => [c, `מחזור ${c}`])]} /><Select label="מערכת נשק" value={f.weaponSystem ?? ALL} onChange={v => set('weaponSystem', v)} options={[[ALL, 'כל מערכות הנשק'], ...WEAPONS]} />{dome && <MultiSelect label="סוללות" values={f.batteries} onChange={v => set('batteries', v)} options={BATTERIES} allLabel="כל הסוללות" />}{find('שם פרטי', first, setFirst)}{find('שם משפחה', last, setLast)}</div>
    {list.length ? <div className="mt-4 max-h-[520px] overflow-auto"><table className="w-full text-sm"><thead className="sticky top-0 bg-card"><tr className="text-xs text-muted-foreground"><th className={'py-2 ' + th}>שם</th><th className={th}>הכשרה</th><th className={th}>מערכת נשק</th><th className={th}>סוללה</th><th className="font-normal">מחזור</th><th className={th}>תפקיד בכוח</th><th className={th}>2 התחומים החזקים</th></tr></thead><tbody>{list.map(r => <tr key={r.id} className="border-t border-border"><td className="py-2 font-medium">{`${r.firstName} ${r.lastName}`.trim() || '—'}</td><td>{r.course}</td><td>{r.weaponSystemOther ? `${r.weaponSystem}: ${r.weaponSystemOther}` : r.weaponSystem || '—'}</td><td>{r.battery || '—'}</td><td className="text-center">{r.cohort}</td><td>{r.role}</td><td className="py-2"><div className="flex flex-wrap gap-1">{DOMAINS.filter(d => r.scores.domains[d.id] != null).sort((a, b) => r.scores.domains[b.id] - r.scores.domains[a.id]).slice(0, 2).map(d => <Chip key={d.id} id={d.id} name={d.name} small />)}</div></td></tr>)}</tbody></table></div> : <p className="py-10 text-center text-sm text-muted-foreground">לא נמצאו משיבים לפי הסינון</p>}</section>
}
function save(kind, rows) {
  let text, type
  if (kind === 'json') { text = JSON.stringify(rows, null, 2); type = 'application/json' } else {
    // A leading = + - @ in a typed name would run as a formula in Excel
    const cell = v => { let s = v == null ? '' : String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s }
    const head = ['respondent_id', 'course', 'weapon_system', 'weapon_system_other', 'battery', 'cohort', 'role', 'first_name', 'last_name', 'submitted_at', 'version', ...ALL_IDS, ...DOMAINS.map(d => `score_${d.code}`), ...SECONDARY.map(s => `sec_${s.key}`), 'na_rate']
    text = '\uFEFF' + [head, ...rows.map(r => [r.respondentCode, r.course, r.weaponSystem, r.weaponSystemOther, r.battery, r.cohort, r.role, r.firstName, r.lastName, r.submittedAt, r.version, ...ALL_IDS.map(i => r.answers[i] ?? 'NA'), ...DOMAINS.map(d => r.scores.domains[d.id]?.toFixed(3)), ...SECONDARY.map(s => r.scores.secondary[s.key]?.toFixed(3)), r.scores.naRate.toFixed(3)])].map(r => r.map(cell).join(',')).join('\n'); type = 'text/csv;charset=utf-8' }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = `learner-profiles.${kind}`; a.click(); URL.revokeObjectURL(a.href)
}
function Gate({ title, text, button, error, busy, onSubmit, isNew }) {
  const [v, setV] = useState('')
  return <form onSubmit={e => { e.preventDefault(); onSubmit(v) }} className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 shadow-md text-center"><Lock className="mx-auto h-8 w-8 text-accent" /><h2 className="mt-3 font-display text-2xl">{title}</h2><p className="mt-2 text-sm text-muted-foreground">{text}</p><Input type="password" aria-label="קוד כניסה" autoComplete={isNew ? 'new-password' : 'current-password'} className="mt-4 text-center" value={v} onChange={e => setV(e.target.value)} />{error && <p className="mt-2 text-sm text-destructive">{error}</p>}<Button type="submit" className="mt-4 w-full" disabled={busy || !v}>{button}</Button></form>
}
const ERR = { bad_code: 'הקוד שגוי', locked: 'יותר מדי ניסיונות. נסה/י שוב בעוד 10 דקות.', not_set: 'עדיין לא הוגדר קוד לדשבורד.' }
export default function Dashboard() {
  const { role } = useRole(), [f, set] = useFilters(), [code, setCode] = useState(getCode), [rows, setRows] = useState(null), [err, setErr] = useState(null), [busy, setBusy] = useState(false)
  const [setup, setSetup] = useState(() => location.hash.startsWith('#setup=') ? location.hash.slice(7) : null)
  const load = useCallback(async c => {
    try { const r = await dashboardRows(c); if (r.error) { if (r.error !== 'locked') { saveCode(null); setCode(null); setRows(null) } setErr(ERR[r.error]); return } saveCode(c); setCode(c); setErr(null); setRows(r.rows.map(x => ({ ...x, scores: computeScores(x.answers) }))) } catch (e) { setErr(e.message) }
  }, [])
  const allowed = canView(role) && !setup
  // Live: a new answer shows up within 15 seconds while the page is in view
  useEffect(() => { if (!code || !allowed) return; load(code); const t = setInterval(() => document.visibilityState === 'visible' && load(code), 15000); return () => clearInterval(t) }, [code, allowed, load])
  const shown = useMemo(() => rows?.filter(r => match(r, f) && (!f.role || r.role === f.role)), [rows, f.course, f.cohort, f.weaponSystem, f.batteries.join(), f.role])
  if (setup) return <Shell><Gate isNew title="בחירת קוד לדשבורד" text="בחר/י קוד של 8 תווים לפחות. את הקוד הזה נותנים רק למפקדים. הקישור הזה עובד פעם אחת." button="שמירת הקוד" busy={busy} error={err} onSubmit={async v => { if (v.length < 8) return setErr('הקוד צריך להכיל לפחות 8 תווים'); setBusy(true); try { if (await setDashboardCode(setup, v)) { navigate('/dashboard', true); setErr(null); setSetup(null); saveCode(v); setCode(v) } else setErr('הקישור כבר נוצל או שאינו תקין') } catch (e) { setErr(e.message) } finally { setBusy(false) } }} /></Shell>
  if (!canView(role)) return <Shell><div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 shadow-md text-center"><Lock className="mx-auto h-8 w-8 text-accent" /><h2 className="mt-3 font-display text-2xl">גישה מוגבלת</h2><p className="mt-2 text-sm text-muted-foreground">הדשבורד זמין למפקדי מסלול, מפקדי קורס/ממ/השלמה וסגל הכשרה חובה. בחר/י תפקיד בדף הראשי.</p></div></Shell>
  if (!code) return <Shell><Gate title="כניסה לדשבורד" text="הזן/י את קוד הכניסה שקיבלת." button="כניסה" busy={busy} error={err} onSubmit={async v => { setBusy(true); await load(v); setBusy(false) }} /></Shell>
  const cohorts = uniq((rows ?? []).filter(r => !f.course || r.course === f.course).map(r => r.cohort)).sort(), pick = (k, label, opts) => <Select label={label} className="w-48" value={f[k] ?? ALL} onChange={v => set(k, v)} options={[[ALL, `${label}: הכל`], ...opts]} />
  return <Shell>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><Tag tone="primary">דשבורד נתונים</Tag><h1 className="mt-2 font-display text-5xl">ההכשרה שלי</h1></div><div className="flex gap-2">{['csv', 'json'].map(k => <Button key={k} variant="outline" disabled={!rows} onClick={() => save(k, rows)}><Download className="h-4 w-4" /> {k.toUpperCase()}</Button>)}</div></div>
    <div className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm leading-relaxed"><b>איך לקרוא את הנתונים?</b> כל תחום מקבל ציון בין <b>1</b> (כמעט לא מתאר אותי) ל-<b>5</b> (מתאר אותי מאוד). ציון <b>3.7 ומעלה = גבוה</b>, <b>2.7–3.6 = בינוני</b>, <b>מתחת ל-2.7 = נמוך</b>. בטבלה מוצגים שני התחומים החזקים של כל חייל.</div>
    {err && <p className="mt-6 text-destructive">{err}</p>}
    {!rows ? !err && <Skeleton className="mt-6 h-96" /> : <><Respondents rows={rows} f={f} set={set} cohorts={cohorts} /><h2 className="mt-10 font-display text-3xl">תמונת מצב</h2>
      <div className="mt-6 flex flex-wrap gap-2">{pick('course', 'קורס', COURSES.filter(c => rows.some(r => r.course === c)))}{pick('cohort', 'מחזור', cohorts)}{pick('weaponSystem', 'מערכת נשק', WEAPONS)}{f.weaponSystem === DOME && <MultiSelect label="סוללות" className="w-48" values={f.batteries} onChange={v => set('batteries', v)} options={BATTERIES} allLabel="סוללה: הכל" />}{pick('role', 'תפקיד', ROLES.filter(x => rows.some(r => r.role === x)))}</div>
      {shown.length ? <Snapshot d={groupStats(shown)} /> : <div className="mt-6 rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">אין משיבים לפי הסינון שנבחר</div>}</>}
  </Shell>
}
