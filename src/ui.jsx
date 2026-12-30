import { forwardRef, useEffect, useState, useSyncExternalStore } from 'react'
import * as S from '@radix-ui/react-select'
import * as P from '@radix-ui/react-popover'
import { Brain, Check, ChevronDown, LayoutDashboard, User } from 'lucide-react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { canView } from './data'
export const cn = (...a) => twMerge(clsx(a))

// Address: path plus filters in the query string
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')
const subs = new Set(); const emit = () => subs.forEach(f => f())
window.addEventListener('popstate', emit)
export const navigate = (to, replace) => { history[replace ? 'replaceState' : 'pushState'](null, '', BASE + to); emit() }
export const useLocation = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => (location.pathname.slice(BASE.length) || '/') + location.search)
export function Link({ to, className, children }) {
  const active = useLocation().split('?')[0] === to
  return <a href={BASE + to} className={cn(className, active && 'active')} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); navigate(to); window.scrollTo(0, 0) }}>{children}</a>
}
const ROLE = 'lp-role', KEY = 'lp-commander-key'
// The commanders' link carries the key after #k=. The device remembers it, and it leaves the address bar at once
export const getKey = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export const saveKey = k => { try { k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY) } catch {} emit() }
export function takeKeyFromLink() {
  if (!location.hash.startsWith('#k=')) return null
  const k = location.hash.slice(3)
  history.replaceState(null, '', location.pathname + location.search)
  try { localStorage.setItem(KEY, k) } catch {}
  return k
}
export function useRole() {
  const role = useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => { try { return localStorage.getItem(ROLE) } catch { return null } })
  return { role, setRole: r => { try { r ? localStorage.setItem(ROLE, r) : localStorage.removeItem(ROLE) } catch {} emit() } }
}

const V = { default: 'bg-primary text-primary-foreground shadow hover:bg-primary/90', outline: 'border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground', ghost: 'hover:bg-accent hover:text-accent-foreground' }
export const Button = ({ className, variant = 'default', ...p }) => <button type="button" className={cn('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-9 px-4 py-2', V[variant], className)} {...p} />
export const Input = ({ className, ...p }) => <input className={cn('flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm', className)} {...p} />
export const Skeleton = ({ className }) => <div className={cn('animate-pulse rounded-md bg-primary/10', className)} />
const TRIGGER = 'flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background data-[placeholder]:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1'
const POP = 'z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95'
const ITEM = 'relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none focus:bg-accent focus:text-accent-foreground'
export function Select({ id, value, onChange, placeholder, options, className, label }) {
  return <S.Root dir="rtl" value={value} onValueChange={onChange}>
    <S.Trigger id={id} aria-label={label} className={cn(TRIGGER, className)}><S.Value placeholder={placeholder} /><S.Icon asChild><ChevronDown className="h-4 w-4 opacity-50" /></S.Icon></S.Trigger>
    <S.Portal><S.Content position="popper" className={cn(POP, 'relative max-h-96 data-[side=bottom]:translate-y-1')}><S.Viewport className="w-full min-w-[var(--radix-select-trigger-width)] p-1">
      {options.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <S.Item key={v} value={v} className={ITEM}><span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center"><S.ItemIndicator><Check className="h-4 w-4" /></S.ItemIndicator></span><S.ItemText>{t}</S.ItemText></S.Item> })}
    </S.Viewport></S.Content></S.Portal>
  </S.Root>
}
// Several values at once; nothing chosen means everything
export function MultiSelect({ values, onChange, options, allLabel, className, label }) {
  const text = !values.length ? allLabel : values.length <= 2 ? values.join(', ') : `${values.length} סוללות`
  const Row = ({ on, onClick, children }) => <button type="button" role="option" aria-selected={on} onClick={onClick} className={cn(ITEM, 'text-right hover:bg-accent hover:text-accent-foreground')}><span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">{on && <Check className="h-4 w-4" />}</span>{children}</button>
  return <P.Root><P.Trigger aria-label={label} className={cn(TRIGGER, className)}><span>{text}</span><ChevronDown className="h-4 w-4 opacity-50" /></P.Trigger>
    <P.Portal><P.Content dir="rtl" align="start" sideOffset={4} className={cn(POP, 'max-h-96 w-[var(--radix-popover-trigger-width)] overflow-y-auto p-1')}><div role="listbox" aria-multiselectable="true">
      <Row on={!values.length} onClick={() => onChange([])}>{allLabel}</Row>
      {options.map(o => <Row key={o} on={values.includes(o)} onClick={() => onChange(values.includes(o) ? values.filter(x => x !== o) : options.filter(x => x === o || values.includes(x)))}>{o}</Row>)}
    </div></P.Content></P.Portal></P.Root>
}
export const Tag = ({ children, tone = 'muted' }) => <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tone === 'primary' ? 'border-primary/40 text-primary bg-primary/10' : tone === 'accent' ? 'border-accent/40 text-accent bg-accent/10' : 'border-border text-muted-foreground'}`}>{children}</span>

export function Shell({ children }) {
  const view = canView(useRole().role) || !!getKey()
  const nav = 'flex items-center gap-1.5 rounded px-3 py-1.5 text-muted-foreground hover:text-foreground [&.active]:bg-secondary [&.active]:text-foreground'
  return <div className="min-h-screen tac-grid"><div className="min-h-screen scanline">
    <header className="sticky top-0 z-30 border-b border-border bg-card/85 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground shadow"><Brain className="h-4 w-4" /></span><span className="font-display text-2xl text-foreground">פרופיל לומד</span><span className="hidden rounded border border-border px-1.5 font-mono text-[10px] text-muted-foreground sm:inline">v2.0</span></Link>
        <nav className="flex items-center gap-1 text-sm"><Link to="/" className={nav}><User className="h-4 w-4" /> שאלון</Link>{view && <Link to="/dashboard" className={nav}><LayoutDashboard className="h-4 w-4" /> דשבורד נתונים</Link>}</nav>
      </div><div className="rainbow-line h-1 w-full" /></header>
    <main className="relative z-10 mx-auto max-w-6xl px-4 py-8">{children}</main>
  </div></div>
}
