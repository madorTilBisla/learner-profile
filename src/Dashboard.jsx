import { useEffect, useState } from 'react'
import { Lightbulb, Target, TrendingDown, TrendingUp, Users } from 'lucide-react'
import { BATTERIES, COURSES, DOMAINS, DOME, EXPOSURE, ROLES, WEAPONS, canView } from './data'
import { STYLE } from './domainStyle'
import { dashboardStats } from './api'
import { NoAccess } from './Gate'
import { MultiSelect, Select, Shell, Skeleton, Tag, navigate, useLocation, useRole } from './ui'
const ALL = '__all'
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
// Averages only: names stay in the private sheet
const toSnapshot = r => ({ n: r.n, byCourse: r.byCourse, domains: DOMAINS.map(d => ({ id: d.id, name: d.name, mean: r.domains[d.id] })), exposure: EXPOSURE.map(e => ({ format: e.format, mean: r.exposure[e.id], benefit: r.benefit[e.id] })) })
const poll = f => { f(); const t = setInterval(() => document.visibilityState === 'visible' && f(), 30000); return () => clearInterval(t) }
export default function Dashboard() {
  const { role } = useRole(), [f, set] = useFilters(), [stats, setStats] = useState(null), [shownFor, setShownFor] = useState(null), [statsErr, setStatsErr] = useState(null)
  const allowed = canView(role), query = JSON.stringify(f)
  // Live: a new answer shows up within 30 seconds while the page is in view
  useEffect(() => {
    if (!allowed) return
    let on = true
    const stop = poll(() => dashboardStats(JSON.parse(query)).then(r => { if (on) { setStats(r); setShownFor(query); setStatsErr(null) } }, e => on && setStatsErr(e.message)))
    return () => { on = false; stop() }
  }, [allowed, query])
  if (!canView(role)) return <Shell><NoAccess /></Shell>
  const cohorts = [...(stats?.cohorts ?? [])].sort(), pick = (k, label, opts) => <Select label={label} className="w-48" value={f[k] ?? ALL} onChange={v => set(k, v)} options={[[ALL, `${label}: הכל`], ...opts]} />
  return <Shell>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><Tag tone="primary">דשבורד נתונים</Tag><h1 className="mt-2 font-display text-5xl">ההכשרה שלי</h1></div></div>
    <div className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm leading-relaxed"><b>איך לקרוא את הנתונים?</b> כל תחום מקבל ציון בין <b>1</b> (כמעט לא מתאר אותי) ל-<b>5</b> (מתאר אותי מאוד). ציון <b>3.7 ומעלה = גבוה</b>, <b>2.7–3.6 = בינוני</b>, <b>מתחת ל-2.7 = נמוך</b>.</div>
    <h2 className="mt-10 font-display text-3xl">תמונת מצב</h2>
    {statsErr && <p className="mt-6 text-destructive">{statsErr}</p>}
    {!stats ? !statsErr && <Skeleton className="mt-6 h-96" /> : <>
      <div className="mt-6 flex flex-wrap gap-2">{pick('course', 'קורס', COURSES.filter(c => stats.courses.includes(c)))}{pick('cohort', 'מחזור', cohorts)}{pick('weaponSystem', 'מערכת נשק', WEAPONS)}{f.weaponSystem === DOME && <MultiSelect label="סוללות" className="w-48" values={f.batteries} onChange={v => set('batteries', v)} options={BATTERIES} allLabel="סוללה: הכל" />}{pick('role', 'תפקיד', ROLES.filter(x => stats.roles.includes(x)))}</div>
      {stats.n ? <div className={`transition-opacity ${shownFor === query ? '' : 'opacity-40'}`} aria-busy={shownFor !== query}><Snapshot d={toSnapshot(stats)} /></div> : <div className="mt-6 rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">אין משיבים לפי הסינון שנבחר</div>}</>}
  </Shell>
}
