import { motion } from 'framer-motion'
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts'
import { Check, Compass, RotateCcw, TriangleAlert } from 'lucide-react'
import { DOMAINS, EXPOSURE, SECONDARY, FREQ } from './data'
import { STYLE } from './domainStyle'
import { Button, Tag } from './ui'
const f2 = v => v === null ? '—' : v.toFixed(2)
function TopStrengths({ scores }) {
  const top = DOMAINS.filter(d => scores.domains[d.id] != null).sort((a, b) => scores.domains[b.id] - scores.domains[a.id]).slice(0, 2)
  if (!top.length) return null
  return <div><h2 className="mb-3 font-display text-3xl">2 התחומים החזקים שלך</h2><div className="grid gap-4 md:grid-cols-2">{top.map((d, i) => { const s = STYLE[d.id], Icon = s.icon; return <motion.div key={d.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .15 }} className="overflow-hidden rounded-2xl border-2 bg-card shadow-md" style={{ borderColor: s.color }}>
    <div className="flex items-center gap-3 p-5 text-white" style={{ background: s.color }}><div className="rounded-xl bg-white/20 p-2.5"><Icon className="h-7 w-7" /></div><div className="flex-1"><div className="text-xs opacity-90">מקום {i + 1}</div><div className="text-2xl font-bold">{d.name}</div></div><div className="font-mono text-3xl font-bold">{scores.domains[d.id].toFixed(1)}</div></div>
    <div className="p-5"><p className="text-sm">{s.what}</p><div className="mt-4 text-xs font-semibold text-muted-foreground">איך להשתמש בזה:</div><ul className="mt-2 space-y-2">{s.tips.map(t => <li key={t} className="flex items-start gap-2 text-sm"><span className="mt-0.5 rounded-full p-0.5 text-white" style={{ background: s.color }}><Check className="h-3 w-3" /></span>{t}</li>)}</ul></div>
  </motion.div> })}</div></div>
}
const Panel = ({ title, children }) => <section className="relative rounded-2xl border border-border bg-card shadow-md p-5"><span className="rainbow-line absolute -top-px right-6 h-1 w-20 rounded-full" /><h3 className="mb-4 text-sm font-semibold text-foreground">{title}</h3>{children}</section>
export default function Results({ scores: e, code, onRestart }) {
  const radar = DOMAINS.map(d => ({ name: d.name, value: e.domains[d.id] ?? 1 }))
  const sec = SECONDARY.map(s => ({ ...s, v: e.secondary[s.key] })).filter(s => s.v !== null).sort((a, b) => b.v - a.v)
  const top = sec.slice(0, 3), low = sec.slice(-3).reverse().filter(s => !top.includes(s))
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><Tag tone="primary">דוח משוב אישי</Tag><h1 className="mt-2 font-display text-5xl">מאפיינים שדיווחת עליהם</h1><p className="mt-1 font-mono text-xs text-muted-foreground">מזהה: {code} · שיעור "לא יודע/ת": {(e.naRate * 100).toFixed(0)}%</p></div><Button variant="outline" onClick={onRestart}><RotateCcw className="h-4 w-4" /> מילוי חדש</Button></div>
    <TopStrengths scores={e} />
    <h2 className="pt-4 font-display text-2xl text-muted-foreground">התמונה המלאה</h2>
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <Panel title="8 התחומים · סקאלה 1–5"><div className="h-80" dir="ltr"><ResponsiveContainer><RadarChart data={radar} outerRadius="72%"><PolarGrid stroke="hsl(var(--border))" /><PolarAngleAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} /><PolarRadiusAxis domain={[1, 5]} tickCount={5} tick={false} axisLine={false} /><Radar dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={.25} strokeWidth={2} isAnimationActive /></RadarChart></ResponsiveContainer></div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{DOMAINS.map(d => <div key={d.id} className="rounded border border-border p-2"><div className="text-xs text-muted-foreground">{d.name}</div>{e.domains[d.id] === null ? <div className="mt-1 flex gap-1 text-[11px] text-accent"><TriangleAlert className="h-3 w-3 shrink-0" />לא ניתן לחשב מדד עקב מיעוט תשובות תקפות</div> : <div className="font-mono text-lg text-primary">{f2(e.domains[d.id])}</div>}</div>)}</div></Panel>
      <Panel title="דרכי למידה שבלטו אצלך"><p className="text-sm text-muted-foreground">{top.length ? <>בדיווח שלך בולטת נטייה להיעזר ב<b className="text-foreground">{top.map(s => s.meaning).join(', ')}</b>.</> : 'לא נאספו מספיק תשובות לחישוב מדדי משנה.'}</p>
        <div className="mt-4 space-y-2.5">{sec.map((s, i) => <div key={s.key}><div className="flex items-center justify-between text-sm"><span className="flex items-center gap-2">{s.name}{s.items.length === 1 && <Tag>פריט אינדיקטיבי (לא סקאלה)</Tag>}</span><span className="font-mono text-xs">{f2(s.v)}</span></div><div className="mt-1 h-1.5 rounded-full bg-secondary"><motion.div initial={{ width: 0 }} animate={{ width: `${(s.v - 1) / 4 * 100}%` }} transition={{ delay: .1 + i * .05, duration: .6 }} className={`h-full rounded-full ${i < 3 ? 'bg-primary' : 'bg-muted-foreground/50'}`} /></div></div>)}</div></Panel>
    </div>
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="המלצות להתנסות"><p className="mb-3 text-sm text-muted-foreground">כדאי לא להיצמד לדרך אחת. נסה/י לשלב גם אסטרטגיות משלימות:</p><ul className="space-y-2">{[...top.slice(0, 1), ...low].map(s => <li key={s.key} className="flex gap-3 rounded border border-border p-3"><Compass className="mt-0.5 h-4 w-4 shrink-0 text-accent" /><div><div className="text-sm font-semibold">{s.tip}</div><div className="text-xs text-muted-foreground">{s.name}</div></div></li>)}</ul></Panel>
      <Panel title="חשיפה בפועל · 12 חודשים אחרונים (נפרד מהתחומים)"><div className="space-y-2">{EXPOSURE.map(x => { const n = e.exposure[x.id]; return <div key={x.id} className="flex items-center justify-between gap-3 border-b border-border pb-2 text-sm last:border-0"><span>{x.format}</span><span className="flex items-center gap-2"><span className="flex gap-0.5">{[1, 2, 3, 4, 5].map(i => <span key={i} className={`h-3 w-2 rounded-sm ${n !== null && i <= n ? 'bg-accent' : 'bg-border'}`} />)}</span><span className="w-28 text-left text-xs text-muted-foreground">{n === null ? 'לא רלוונטי' : FREQ[n - 1]}</span></span></div> })}</div></Panel>
    </div>
    <p className="rounded-2xl border border-accent/30 bg-accent/5 p-4 text-center text-sm text-accent">התוצאה מבוססת על דיווח עצמי בלבד ואינה מבחן יכולת, אבחון פסיכולוגי או מדד להישגים.</p>
  </div>
}
