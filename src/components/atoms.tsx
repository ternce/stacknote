import { useState, useEffect, useRef, type ReactNode } from 'react'
import type { Env } from '../types'
import { ICopy, IMore } from '../icons'

// ── Tag ───────────────────────────────────────────────────────────────────────
export function Tag({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <span
      onClick={(e) => { e.stopPropagation(); onClick?.() }}
      className={`px-1.5 py-0.5 rounded text-[10px] font-mono text-[#566276] bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] ${onClick ? 'cursor-pointer hover:text-[#6f7b8e] hover:border-[rgba(255,255,255,0.12)]' : ''} transition-colors`}
    >
      #{label}
    </span>
  )
}

// ── EnvBadge ──────────────────────────────────────────────────────────────────
const ENV_COLORS: Record<string, string> = {
  DEV: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
  STAGE: 'text-amber-400 bg-amber-400/10 border-amber-400/25',
  PROD: 'text-red-400 bg-red-400/10 border-red-400/25',
}

export function EnvBadge({ env, active = true, onClick }: { env: Env; active?: boolean; onClick?: () => void }) {
  if (!env) return null
  const colors = active
    ? ENV_COLORS[env]
    : 'text-[#374153] border-transparent hover:text-[#566276]'
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick?.() }}
      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-medium border transition-colors ${colors} ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {env}
    </button>
  )
}

// ── CopyBtn ───────────────────────────────────────────────────────────────────
export function CopyBtn({ value, label = 'Copy', onCopied }: { value: string; label?: string; onCopied?: () => void }) {
  const [copied, setCopied] = useState(false)
  const copy = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard.writeText(value).catch(() => {})
    setCopied(true)
    onCopied?.()
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <button
      onClick={copy}
      className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all ${copied ? 'text-emerald-400 bg-emerald-400/10' : 'text-[#566276] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.06)]'}`}
    >
      {copied ? '✓ Copied' : <><ICopy /> {label}</>}
    </button>
  )
}

// ── ThreeDotMenu ──────────────────────────────────────────────────────────────
export interface MenuItem {
  label: string
  onClick: () => void
  danger?: boolean
  icon?: ReactNode
}

export function ThreeDotMenu({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(o => !o) }}
        className="p-1.5 rounded-md text-[#374153] hover:text-[#6f7b8e] hover:bg-[rgba(255,255,255,0.05)] transition-colors"
      >
        <IMore />
      </button>
      {open && (
        <div className="absolute right-0 top-7 z-50 w-48 bg-[#101621] border border-[rgba(255,255,255,0.1)] rounded-xl shadow-2xl overflow-hidden py-1">
          {items.map((item, i) => (
            <button
              key={i}
              onClick={(e) => { e.stopPropagation(); item.onClick(); setOpen(false) }}
              className={`w-full flex items-center gap-2 text-left px-3 py-2 text-[12px] transition-colors ${item.danger ? 'text-red-400 hover:bg-red-400/10' : 'text-[#aab4c3] hover:bg-[rgba(255,255,255,0.06)] hover:text-[#dce3ee]'}`}
            >
              {item.icon && <span className="opacity-60">{item.icon}</span>}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── EmptyState ────────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, subtitle, action, onAction }: {
  icon: ReactNode
  title: string
  subtitle: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-12 h-12 rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.06)] flex items-center justify-center text-[#374153] mb-4">
        {icon}
      </div>
      <p className="text-[13px] text-[#374153] font-medium mb-1">{title}</p>
      <p className="text-[12px] text-[#283140] mb-4">{subtitle}</p>
      {action && onAction && (
        <button
          onClick={onAction}
          className="px-3 py-1.5 rounded-lg text-[12px] text-[#d6ad3a] hover:bg-[rgba(214,173,58,0.08)] transition-colors"
        >
          {action}
        </button>
      )}
    </div>
  )
}

// ── SimpleMarkdown ────────────────────────────────────────────────────────────
export function SimpleMarkdown({ text }: { text: string }) {
  const lines = text.split('\n')
  const elements: ReactNode[] = []
  let inCode = false
  let codeBlock: string[] = []

  const renderInline = (str: string) => {
    const parts = str.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g)
    return parts.map((p, i) => {
      if (p.startsWith('`') && p.endsWith('`')) return <code key={i} className="font-mono text-[#8fb7e8] bg-[rgba(214,173,58,0.1)] px-1 rounded text-[11px]">{p.slice(1, -1)}</code>
      if (p.startsWith('**') && p.endsWith('**')) return <strong key={i} className="text-[#dce3ee]">{p.slice(2, -2)}</strong>
      if (p.startsWith('*') && p.endsWith('*')) return <em key={i}>{p.slice(1, -1)}</em>
      return p
    })
  }

  lines.forEach((line, i) => {
    if (line.startsWith('```')) {
      if (!inCode) { inCode = true; codeBlock = [] }
      else {
        elements.push(
          <pre key={`code-${i}`} className="font-mono text-[12px] text-[#8fb7e8] bg-[rgba(0,0,0,0.3)] rounded-lg px-3 py-2.5 overflow-x-auto border border-[rgba(214,173,58,0.1)] my-2">
            <code>{codeBlock.join('\n')}</code>
          </pre>
        )
        inCode = false
      }
      return
    }
    if (inCode) { codeBlock.push(line); return }
    if (line.startsWith('## ')) { elements.push(<h2 key={i} className="text-[13px] font-semibold text-[#dce3ee] mt-3 mb-1">{line.slice(3)}</h2>); return }
    if (line.startsWith('# ')) { elements.push(<h1 key={i} className="text-[15px] font-bold text-[#dce3ee] mt-2 mb-1">{line.slice(2)}</h1>); return }
    if (line.match(/^\d+\. /)) { elements.push(<div key={i} className="text-[12px] text-[#aab4c3] leading-relaxed pl-2">{line.replace(/^\d+\. /, (m) => m)}{renderInline(line.replace(/^\d+\. /, ''))}</div>); return }
    if (line.startsWith('- ')) { elements.push(<div key={i} className="flex gap-2 text-[12px] text-[#aab4c3] leading-relaxed"><span className="text-[#374153] shrink-0">•</span><span>{renderInline(line.slice(2))}</span></div>); return }
    if (line === '') { elements.push(<div key={i} className="h-1.5" />); return }
    elements.push(<p key={i} className="text-[12px] text-[#aab4c3] leading-relaxed">{renderInline(line)}</p>)
  })

  return <div className="space-y-0.5">{elements}</div>
}

// ── relative time ─────────────────────────────────────────────────────────────
export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'Just now'
  if (min < 60) return `${min} min ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.floor(hr / 24)
  if (day === 1) return 'Yesterday'
  if (day < 7) return `${day} days ago`
  return new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric' })
}
