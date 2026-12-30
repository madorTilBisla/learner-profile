import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ClipboardList, LayoutDashboard, LoaderCircle, Send, Sparkles, UserCheck, UserCog } from 'lucide-react'
import { toast } from 'sonner'
import { ALL_IDS, BATTERIES, COURSES, DOMAINS, DOME, EXPOSURE, FREQ, OTHER, ROLES, SCALE, WEAPONS, canView, computeScores, itemId } from './data'
import { findMyProfile, getProfile, submitProfile } from './api'
import { Button, Input, Link, Select, Shell, Skeleton, Tag, cn, useRole } from './ui'
import Results from './Results'

function Intro({ role, setRole, onStart, onLookup, onDemo }) {
  const view = canView(role)
  return <div className="mx-auto max-w-3xl">
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="text-center"><div className="mb-4 flex justify-center gap-2"><Tag tone="primary">v2.0</Tag></div><h1 className="font-display text-5xl sm:text-7xl">פרופיל לומד <span className="text-primary">ודרכי למידה</span></h1><p className="mx-auto mt-4 max-w-xl text-muted-foreground">כלי דיווח עצמי ללמידה ארגונית. אין תשובות נכונות או לא נכונות — זה לא מבחן.</p></motion.div>
    {!role ? <div className="mt-10 rounded-2xl border border-border bg-card p-6 shadow-md"><h2 className="text-xl font-bold">מה התפקיד שלך?</h2><p className="text-sm text-muted-foreground">נתחיל מזה — כך נדע מה להציג לך.</p><div className="mt-5 grid gap-3 sm:grid-cols-2">{ROLES.map(r => <button key={r} onClick={() => setRole(r)} className="flex items-center justify-between rounded-xl border-2 border-border p-4 text-right font-semibold transition hover:border-primary hover:bg-primary/5">{r}<ArrowLeft className="h-4 w-4 text-muted-foreground" /></button>)}</div></div>
      : <div className="mt-10"><div className="mb-4 flex items-center justify-center gap-2 text-sm text-muted-foreground"><UserCog className="h-4 w-4" /> תפקיד: <b className="text-foreground">{role}</b><button className="text-primary underline" onClick={() => setRole(null)}>שינוי</button></div>
        <div className={`grid gap-4 ${view ? 'sm:grid-cols-2' : ''}`}><button onClick={onStart} className="group rounded-2xl border-2 border-primary bg-primary p-6 text-right text-primary-foreground shadow-md transition hover:-translate-y-0.5"><ClipboardList className="h-8 w-8" /><div className="mt-3 text-2xl font-bold">מילוי שאלון</div><div className="text-sm opacity-90">כ-12 דקות · תקבל/י משוב אישי בסוף</div></button>
          {view && <Link to="/dashboard" className="rounded-2xl border-2 border-border bg-card p-6 text-right shadow-md transition hover:-translate-y-0.5 hover:border-primary"><LayoutDashboard className="h-8 w-8 text-primary" /><div className="mt-3 text-2xl font-bold">דשבורד נתונים</div><div className="text-sm text-muted-foreground">תמונת מצב על החניכים וההכשרה</div></Link>}</div>
        <div className="mt-4 flex flex-wrap justify-center gap-2"><Button variant="outline" onClick={onLookup}><UserCheck className="h-4 w-4" /> מילאתי כבר — לתוצאות שלי</Button><Button variant="ghost" onClick={onDemo}><Sparkles className="h-4 w-4" /> מילוי אוטומטי (הדגמה)</Button></div></div>}
  </div>
}
const FIELDS = [{ k: 'firstName', label: 'שם פרטי', ph: '' }, { k: 'lastName', label: 'שם משפחה', ph: '' }, { k: 'course', label: 'הכשרה', ph: 'בחר/י הכשרה', options: COURSES }, { k: 'weaponSystem', label: 'מערכת נשק', ph: 'בחר/י מערכת נשק', options: WEAPONS }, { k: 'weaponSystemOther', label: 'איזו מערכת נשק?', ph: 'כתוב/כתבי את שם המערכת', when: OTHER }, { k: 'battery', label: 'סוללה', ph: 'בחר/י סוללה', options: BATTERIES, when: DOME }, { k: 'cohort', label: 'מחזור', ph: 'לדוגמה: 47' }]
function Details({ initial, onSubmit, onBack, title = 'פרטים אישיים ושיוך', subtitle = 'תאריך האיסוף וגרסת השאלון (v2.0) נשמרים אוטומטית.', submitLabel = 'המשך לשאלון', submitting, notice }) {
  const [v, setV] = useState(initial), [err, setErr] = useState({})
  const set = (k, x) => { setV(k === 'weaponSystem' ? { ...v, weaponSystem: x, battery: x === DOME ? v.battery : '', weaponSystemOther: x === OTHER ? v.weaponSystemOther : '' } : { ...v, [k]: x }); setErr({ ...err, [k]: undefined }) }
  const shown = FIELDS.filter(f => !f.when || v.weaponSystem === f.when)
  const go = () => { const t = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()])), bad = shown.filter(f => !t[f.k]); if (bad.length) return setErr(Object.fromEntries(bad.map(f => [f.k, 'שדה חובה']))); onSubmit(t) }
  return <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-card shadow-md p-6 sm:p-8"><Tag tone="primary">שלב 0 · פרטי רקע</Tag><h2 className="mt-3 font-display text-4xl">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
    <div className="mt-6 grid gap-4 sm:grid-cols-2">{shown.map(f => <div key={f.k}><label htmlFor={f.k} className="text-sm font-medium leading-none">{f.label}</label>{f.options ? <Select id={f.k} className="mt-1.5" value={v[f.k]} onChange={x => set(f.k, x)} placeholder={f.ph} options={f.options} /> : <Input id={f.k} maxLength={100} className="mt-1.5" placeholder={f.ph} value={v[f.k]} onChange={e => set(f.k, e.target.value)} />}{err[f.k] && <p className="mt-1 text-xs text-destructive">{err[f.k]}</p>}</div>)}</div>
    {notice && <p className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{notice}</p>}
    <div className="mt-8 flex justify-between"><Button variant="ghost" onClick={onBack}>חזרה</Button><Button onClick={go} disabled={submitting}>{submitLabel} <ArrowLeft className="h-4 w-4" /></Button></div></div>
}
function Item({ index, text, value, scale, naLabel, onChange }) {
  const done = value !== undefined
  return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .03 }} className={cn('rounded-2xl border bg-card shadow-sm p-4 transition-colors', done ? 'border-primary/30' : 'border-border')}>
    <div className="flex gap-3"><span className={cn('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-xs', done ? 'bg-primary text-primary-foreground' : 'border border-border text-muted-foreground')}>{String(index + 1).padStart(2, '0')}</span><p className="font-medium leading-relaxed">{text}</p></div>
    <div className="mt-4 grid grid-cols-5 gap-1.5 sm:grid-cols-[repeat(5,1fr)_auto]">{scale.map((s, i) => { const n = i + 1, on = value === n; return <button key={n} type="button" onClick={() => onChange(n)} aria-pressed={on} className={cn('group flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center transition-all', on ? 'border-primary bg-primary/15 text-foreground shadow-[0_0_0_1px_hsl(var(--primary))]' : 'border-border hover:border-primary/50 hover:bg-secondary')}><span className="flex gap-0.5">{[0, 1, 2, 3, 4].map(j => <span key={j} className={cn('h-2.5 w-1 rounded-sm', j < n ? on ? 'bg-primary' : 'bg-muted-foreground/50' : 'bg-border')} />)}</span><span className="text-[11px] leading-tight text-muted-foreground group-aria-pressed:text-foreground">{s}</span></button> })}
      <button type="button" onClick={() => onChange(null)} aria-pressed={value === null} className={cn('col-span-5 rounded-xl border border-dashed px-3 py-2 text-xs transition-colors sm:col-span-1', value === null ? 'border-accent bg-accent/15 text-accent' : 'border-border text-muted-foreground hover:border-accent/50')}>{naLabel}</button></div></motion.div>
}
const STEPS = [...DOMAINS.map((d, i) => ({ title: `מקטע ${i + 1}`, items: d.items.map((text, j) => ({ id: itemId(d.id, j), text })), exposure: false })), { title: 'חשיפה והתנסות בפועל', prompt: 'במהלך 12 החודשים האחרונים, באיזו תדירות למדת או רכשת ידע באמצעות כל אחת מהדרכים הבאות?', items: EXPOSURE, exposure: true }]
function Questions({ answers, setAnswers, onDone, onBack, submitting }) {
  const [n, setN] = useState(0), s = STEPS[n], full = x => x.items.every(i => i.id in answers), count = s.items.filter(i => i.id in answers).length, ok = full(s)
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [n])
  return <div className="mx-auto max-w-3xl">
    <div className="sticky top-14 z-20 -mx-4 mb-6 border-b border-border bg-background/90 px-4 py-3 backdrop-blur"><div className="flex items-center justify-between text-xs"><span className="font-mono text-muted-foreground">שלב {n + 1}/9</span><span className="font-mono text-primary">{count}/{s.items.length} נענו</span></div><div className="mt-2 grid grid-cols-9 gap-1">{STEPS.map((x, i) => <button key={i} type="button" disabled={i > n && !STEPS.slice(0, i).every(full)} onClick={() => setN(i)} aria-label={`שלב ${i + 1}`} className={cn('h-1.5 rounded-full transition-colors', i === n ? 'bg-accent' : full(x) ? 'bg-primary' : 'bg-border')} />)}</div></div>
    <AnimatePresence mode="wait"><motion.div key={n} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: .25 }}><Tag tone={s.exposure ? 'accent' : 'primary'}>{s.exposure ? 'פרק 9 · נפרד' : `תחום ${n + 1} מתוך 8`}</Tag><h2 className="mt-2 font-display text-4xl">{s.title}</h2><p className="mt-1 text-muted-foreground">{s.prompt ?? 'באיזו מידה כל אחד מההיגדים הבאים מתאר אותך?'}</p><div className="mt-6 space-y-3">{s.items.map((t, i) => <Item key={t.id} index={i} text={t.text} value={answers[t.id]} scale={s.exposure ? FREQ : SCALE} naLabel={s.exposure ? 'לא רלוונטי' : 'לא יודע/ת או לא רלוונטי'} onChange={v => setAnswers(a => ({ ...a, [t.id]: v }))} />)}</div></motion.div></AnimatePresence>
    <div className="mt-8 flex items-center justify-between gap-3"><Button variant="ghost" onClick={() => n === 0 ? onBack() : setN(n - 1)}><ArrowRight className="h-4 w-4" /> הקודם</Button>{!ok && <span className="text-xs text-muted-foreground">יש לענות על כל ההיגדים כדי להמשיך</span>}{n < STEPS.length - 1 ? <Button disabled={!ok} onClick={() => setN(n + 1)}>הבא <ArrowLeft className="h-4 w-4" /></Button> : <Button disabled={!ok || submitting} onClick={onDone}>{submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} סיום ושליחה</Button>}</div></div>
}
const KEY = 'learnerProfile:resultId', EMPTY = { firstName: '', lastName: '', course: '', weaponSystem: '', weaponSystemOther: '', battery: '', cohort: '' }
const store = id => { try { id ? localStorage.setItem(KEY, id) : localStorage.removeItem(KEY) } catch {} }
export default function Quiz() {
  const { role, setRole } = useRole(), [view, setView] = useState('checking'), [meta, setMeta] = useState(EMPTY), [answers, setAnswers] = useState({}), [result, setResult] = useState(null), [missing, setMissing] = useState(false), [busy, setBusy] = useState(false)
  const show = r => { setResult({ scores: computeScores(r.answers), code: r.code }); setView('result'); window.scrollTo({ top: 0 }) }
  useEffect(() => { let id = null; try { id = localStorage.getItem(KEY) } catch {} if (!id) return setView('intro'); getProfile(id).then(r => { if (r) show(r); else { store(null); setView('intro') } }).catch(() => setView('intro')) }, [])
  const run = async f => { setBusy(true); try { await f() } catch (e) { toast.error(e.message) } finally { setBusy(false) } }
  const demo = () => { const a = {}; for (const i of ALL_IDS) a[i] = Math.random() < .05 ? null : 1 + Math.floor(Math.random() * 5); for (const e of EXPOSURE) a[e.id] = 1 + Math.floor(Math.random() * 5); show({ answers: a, code: 'DEMO' }) }
  return <Shell>
    {view === 'checking' && <Skeleton className="mx-auto h-96 max-w-3xl" />}
    {view === 'intro' && <Intro role={role} setRole={setRole} onStart={() => setView('meta')} onLookup={() => { setMissing(false); setView('lookup') }} onDemo={demo} />}
    {view === 'meta' && <Details key="meta" initial={meta} onBack={() => setView('intro')} onSubmit={m => { setMeta(m); setView('quiz') }} />}
    {view === 'lookup' && <Details key="lookup" initial={EMPTY} onBack={() => setView('intro')} title="מילאתי כבר" subtitle="מלא/י את אותם פרטים שמילאת בשאלון, ונציג את התוצאות שלך." submitLabel={busy ? 'מחפש…' : 'לתוצאות שלי'} submitting={busy} notice={missing ? 'לא נמצא שאלון עם הפרטים האלה. בדוק/בדקי שהפרטים זהים למה שמילאת.' : undefined} onSubmit={m => { setMissing(false); run(async () => { const r = await findMyProfile(m); if (r) { store(r.id); show(r) } else setMissing(true) }) }} />}
    {view === 'quiz' && <Questions answers={answers} setAnswers={setAnswers} submitting={busy} onBack={() => setView('meta')} onDone={() => run(async () => { const r = await submitProfile({ ...meta, role: role ?? '', answers }); store(r.id); show(r) })} />}
    {view === 'result' && result && <Results {...result} onRestart={() => { store(null); setAnswers({}); setMeta(EMPTY); setResult(null); setView('intro') }} />}
  </Shell>
}
