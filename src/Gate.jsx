import { useState } from 'react'
import { Lock } from 'lucide-react'
import { Button, Input } from './ui'
const box = 'mx-auto max-w-md rounded-2xl border border-border bg-card p-8 shadow-md text-center'
const Head = ({ title, text }) => <><Lock className="mx-auto h-8 w-8 text-accent" /><h2 className="mt-3 font-display text-2xl">{title}</h2><p className="mt-2 text-sm text-muted-foreground">{text}</p></>
export function Gate({ title, text, button, error, busy, onSubmit, isNew }) {
  const [v, setV] = useState('')
  return <form className={box} onSubmit={e => { e.preventDefault(); onSubmit(v) }}><Head title={title} text={text} /><Input type="password" aria-label="קוד כניסה" autoComplete={isNew ? 'new-password' : 'current-password'} className="mt-4 text-center" value={v} onChange={e => setV(e.target.value)} />{error && <p className="mt-2 text-sm text-destructive">{error}</p>}<Button type="submit" className="mt-4 w-full" disabled={busy || !v}>{button}</Button></form>
}
export const NoAccess = () => <div className={box}><Head title="גישה מוגבלת" text="הדשבורד זמין למפקדי מסלול, מפקדי קורס/ממ/השלמה וסגל הכשרה חובה. בחר/י תפקיד בדף הראשי." /></div>
