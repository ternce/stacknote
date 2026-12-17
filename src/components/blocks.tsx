import { useState } from 'react'
import type { Item, CommandContent, CredentialContent, ProblemContent, PromptContent, TaskContent, NoteContent, LinkContent, ProblemStatus, CanvasContent } from '../types'
import { useApp } from '../store'
import { Tag, EnvBadge, CopyBtn, ThreeDotMenu, SimpleMarkdown, relativeTime, type MenuItem } from './atoms'
import { ITerminal, IKey, IBug, ISparkle, ICheck, INote, ILink, IPin, IEdit, IDuplicate, IMove, IArchive, ITrash, IExternalLink } from '../icons'
import { SmartNoteEditor } from './SmartNoteEditor'

// ── Shared block menu builder ──────────────────────────────────────────────────
function useBlockMenu(
  item: Item,
  onEdit: (i: Item) => void,
  onMove: (i: Item) => void,
  onOpen?: (i: Item) => void,
) {
  const { duplicateItem, pinItem, archiveItem, deleteItem } = useApp()
  const baseMenuItems: MenuItem[] = [
    ...(onOpen ? [{ label: 'Open details', onClick: () => onOpen(item) }] : []),
    { label: 'Edit', icon: <IEdit />, onClick: () => onEdit(item) },
    { label: 'Duplicate', icon: <IDuplicate />, onClick: () => duplicateItem(item.id) },
    { label: item.pinned ? 'Unpin' : 'Pin to Quick Access', icon: <IPin active={item.pinned} />, onClick: () => pinItem(item.id, !item.pinned) },
    { label: 'Move to project', icon: <IMove />, onClick: () => onMove(item) },
    { label: 'Archive', icon: <IArchive />, onClick: () => archiveItem(item.id) },
    { label: 'Delete', icon: <ITrash />, onClick: () => deleteItem(item.id), danger: true },
  ]
  return baseMenuItems
}

// ── Block wrapper ─────────────────────────────────────────────────────────────
function BlockShell({
  children,
  onClick,
}: {
  children: React.ReactNode
  onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      className="rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] overflow-hidden hover:border-[rgba(255,255,255,0.09)] transition-colors cursor-pointer"
    >
      {children}
    </div>
  )
}

// ── Command Block ──────────────────────────────────────────────────────────────
export function CommandBlock({
  item,
  onEdit,
  onMove,
  onOpen,
}: {
  item: Item
  onEdit: (i: Item) => void
  onMove: (i: Item) => void
  onOpen: (i: Item) => void
}) {
  const { pinItem, toast } = useApp()
  const c = item.content as CommandContent
  const menuItems = useBlockMenu(item, onEdit, onMove, onOpen)

  return (
    <BlockShell onClick={() => onOpen(item)}>
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[rgba(255,255,255,0.05)]">
        <div className="w-7 h-7 rounded-lg bg-[rgba(214,173,58,0.12)] flex items-center justify-center text-[#8fb7e8] shrink-0">
          <ITerminal />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold text-[#dce3ee]">{item.title}</div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            <span className="text-[10px] text-[#374153] font-mono">Command</span>
            {item.environment && <EnvBadge env={item.environment} />}
            {item.tags.map(t => <Tag key={t} label={t} />)}
            <span className="text-[10px] text-[#283140] font-mono ml-auto">{relativeTime(item.updatedAt)}</span>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
          <CopyBtn value={c.command} onCopied={() => toast('Command copied')} />
          <button
            onClick={() => pinItem(item.id, !item.pinned)}
            className={`p-1.5 rounded-md transition-colors ${item.pinned ? 'text-[#d6ad3a] bg-[rgba(214,173,58,0.1)]' : 'text-[#374153] hover:text-[#6f7b8e] hover:bg-[rgba(255,255,255,0.05)]'}`}
          >
            <IPin active={item.pinned} />
          </button>
          <ThreeDotMenu items={menuItems} />
        </div>
      </div>
      <div className="px-4 py-3">
        <pre
          className="font-mono text-[12px] text-[#8fb7e8] bg-[rgba(0,0,0,0.35)] rounded-lg px-3.5 py-2.5 overflow-x-auto border border-[rgba(214,173,58,0.1)] cursor-pointer"
          onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(c.command).catch(() => {}); toast('Command copied') }}
          title="Click to copy"
        >
          <code>{c.command}</code>
        </pre>
        {c.description && <p className="text-[11px] text-[#566276] mt-2">{c.description}</p>}
      </div>
    </BlockShell>
  )
}

// ── Credential Block ───────────────────────────────────────────────────────────
export function CredentialBlock({
  item,
  onEdit,
  onMove,
  onOpen,
}: {
  item: Item
  onEdit: (i: Item) => void
  onMove: (i: Item) => void
  onOpen: (i: Item) => void
}) {
  const { workspace, pinItem, toast } = useApp()
  const [revealed, setRevealed] = useState(false)
  const c = item.content as CredentialContent
  const menuItems = useBlockMenu(item, onEdit, onMove, onOpen)
  const connStr = `postgresql://${c.username}:${c.password}@${c.host}:${c.port}/${c.database ?? 'db'}`
  const { lockCredentials } = workspace.settings

  const fields = [
    { label: 'Host', value: c.host },
    { label: 'Port', value: c.port },
    { label: 'Database', value: c.database ?? '—' },
    { label: 'Username', value: c.username },
    { label: 'Password', value: revealed ? c.password : '••••••••••••', secret: true },
  ]

  return (
    <BlockShell onClick={() => onOpen(item)}>
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[rgba(255,255,255,0.05)]">
        <div className="w-7 h-7 rounded-lg bg-[rgba(251,191,36,0.1)] flex items-center justify-center text-amber-400 shrink-0">
          <IKey />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-[13px] font-semibold text-[#dce3ee]">{item.title}</div>
            <span className="text-[9px] font-medium px-1.5 py-0.5 rounded border text-[#566276] border-[rgba(255,255,255,0.06)] font-mono">
              {revealed ? 'Sensitive' : 'Locked'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-[10px] text-[#374153] font-mono">Credential</span>
            {item.environment && <EnvBadge env={item.environment} />}
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
          {!lockCredentials && (
            <button
              onClick={() => setRevealed(r => !r)}
              className="px-2 py-1 rounded-md text-[11px] font-medium text-[#566276] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.06)] transition-colors"
            >
              {revealed ? 'Hide' : 'Show'}
            </button>
          )}
          {lockCredentials && (
            <button
              onClick={() => { setRevealed(r => !r) }}
              className="px-2 py-1 rounded-md text-[11px] font-medium text-[#566276] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.06)] transition-colors"
            >
              {revealed ? 'Lock' : 'Reveal'}
            </button>
          )}
          <CopyBtn value={connStr} label="Copy conn" onCopied={() => toast('Connection string copied')} />
          <button
            onClick={() => pinItem(item.id, !item.pinned)}
            className={`p-1.5 rounded-md transition-colors ${item.pinned ? 'text-[#d6ad3a] bg-[rgba(214,173,58,0.1)]' : 'text-[#374153] hover:text-[#6f7b8e] hover:bg-[rgba(255,255,255,0.05)]'}`}
          >
            <IPin active={item.pinned} />
          </button>
          <ThreeDotMenu items={menuItems} />
        </div>
      </div>
      <div className="px-4 py-3 grid grid-cols-2 gap-x-8 gap-y-2">
        {fields.map(f => (
          <div key={f.label} className="flex items-center gap-3 group/field">
            <span className="text-[10px] text-[#374153] font-mono w-16 shrink-0">{f.label}</span>
            <span className={`text-[12px] font-mono flex-1 ${f.secret ? 'text-[#8f9aab] tracking-[0.1em]' : 'text-[#adb8c8]'}`}>
              {f.value}
            </span>
            {!f.secret && (
              <button
                onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(f.value).catch(() => {}); toast(`${f.label} copied`) }}
                className="opacity-0 group-hover/field:opacity-100 p-0.5 rounded text-[#374153] hover:text-[#6f7b8e] transition-all"
              >
                <IKey />
              </button>
            )}
          </div>
        ))}
      </div>
    </BlockShell>
  )
}

// ── Problem Block ──────────────────────────────────────────────────────────────
const STATUS_STYLES: Record<ProblemStatus, string> = {
  open: 'text-red-400 bg-red-400/10 border-red-400/20',
  investigating: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  solved: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
}
const STATUS_LABELS: Record<ProblemStatus, string> = {
  open: 'Open',
  investigating: 'Investigating',
  solved: 'Solved',
}

export function ProblemBlock({
  item,
  onEdit,
  onMove,
  onOpen,
}: {
  item: Item
  onEdit: (i: Item) => void
  onMove: (i: Item) => void
  onOpen: (i: Item) => void
}) {
  const { setProblemStatus, toast } = useApp()
  const [expanded, setExpanded] = useState(false)
  const c = item.content as ProblemContent
  const menuItems = useBlockMenu(item, onEdit, onMove, onOpen)

  const statusMenu: MenuItem[] = [
    { label: 'Mark Open', onClick: () => setProblemStatus(item.id, 'open') },
    { label: 'Mark Investigating', onClick: () => setProblemStatus(item.id, 'investigating') },
    { label: 'Mark Solved', onClick: () => setProblemStatus(item.id, 'solved') },
    ...menuItems.filter(m => m.label !== 'Open details'),
  ]

  return (
    <BlockShell onClick={() => setExpanded(e => !e)}>
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="w-7 h-7 rounded-lg bg-[rgba(239,68,68,0.1)] flex items-center justify-center text-red-400 shrink-0">
          <IBug />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="text-[13px] font-semibold text-[#dce3ee]">{item.title}</div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${STATUS_STYLES[c.status]}`}>
              {STATUS_LABELS[c.status]}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            <span className="text-[10px] text-[#374153] font-mono">Problem</span>
            {item.environment && <EnvBadge env={item.environment} />}
            {item.tags.map(t => <Tag key={t} label={t} />)}
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
          <button
            onClick={e => { e.stopPropagation(); setExpanded(v => !v) }}
            className="px-2 py-1 rounded-md text-[11px] font-medium text-[#566276] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.06)] transition-colors"
          >
            {expanded ? 'Collapse' : 'Details'}
          </button>
          <ThreeDotMenu items={statusMenu} />
        </div>
      </div>
      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-[rgba(255,255,255,0.05)] space-y-3">
          <div>
            <div className="text-[10px] text-[#374153] uppercase tracking-widest font-semibold mb-1.5">Problem</div>
            <p className="text-[12px] text-[#8f9aab] leading-relaxed">{c.problem}</p>
          </div>
          {c.tried && (
            <div>
              <div className="text-[10px] text-[#374153] uppercase tracking-widest font-semibold mb-1.5">What I tried</div>
              <p className="text-[12px] text-[#8f9aab] leading-relaxed">{c.tried}</p>
            </div>
          )}
          {c.solution && (
            <div>
              <div className="text-[10px] text-[#374153] uppercase tracking-widest font-semibold mb-1.5">Solution</div>
              <p className="text-[12px] text-[#8f9aab] leading-relaxed mb-2">{c.solution}</p>
              {c.relatedCommand && (
                <pre className="font-mono text-[11px] text-[#8fb7e8] bg-[rgba(0,0,0,0.35)] rounded-lg px-3 py-2.5 overflow-x-auto border border-[rgba(214,173,58,0.1)]">
                  <code>{c.relatedCommand}</code>
                </pre>
              )}
              <div className="mt-2" onClick={e => e.stopPropagation()}>
                <CopyBtn value={c.solution} label="Copy solution" onCopied={() => toast('Solution copied')} />
              </div>
            </div>
          )}
        </div>
      )}
    </BlockShell>
  )
}

// ── Prompt Block ───────────────────────────────────────────────────────────────
const AI_COLORS: Record<string, string> = {
  ChatGPT: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  Claude: 'text-violet-400 bg-violet-400/10 border-violet-400/20',
  Codex: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  Gemini: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
  Generic: 'text-[#566276] bg-[rgba(255,255,255,0.04)] border-[rgba(255,255,255,0.08)]',
}

export function PromptBlock({
  item,
  onEdit,
  onMove,
  onOpen,
}: {
  item: Item
  onEdit: (i: Item) => void
  onMove: (i: Item) => void
  onOpen: (i: Item) => void
}) {
  const { workspace, toast } = useApp()
  const c = item.content as PromptContent
  const menuItems = useBlockMenu(item, onEdit, onMove, onOpen)
  const project = workspace.projects.find(p => p.id === item.projectId)

  const copyWithContext = () => {
    const ctx = project ? `# ${project.name} Context\n\n${project.context.summary}\n\nStack: ${project.context.stack.join(', ')}\n\n---\n\n` : ''
    navigator.clipboard.writeText(ctx + c.text).catch(() => {})
    toast('Prompt + context copied')
  }

  return (
    <BlockShell onClick={() => onOpen(item)}>
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="w-7 h-7 rounded-lg bg-[rgba(168,85,247,0.1)] flex items-center justify-center text-violet-400 shrink-0">
          <ISparkle />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="text-[13px] font-semibold text-[#dce3ee]">{item.title}</div>
            {c.aiTool && (
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-medium border ${AI_COLORS[c.aiTool] ?? AI_COLORS.Generic}`}>
                {c.aiTool}
              </span>
            )}
          </div>
          <p className="text-[12px] text-[#566276] mt-0.5 truncate font-mono">"{c.text.slice(0, 80)}{c.text.length > 80 ? '…' : ''}"</p>
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
          <CopyBtn value={c.text} label="Copy" onCopied={() => toast('Prompt copied')} />
          {project && (
            <button
              onClick={copyWithContext}
              className="px-2 py-1 rounded-md text-[11px] font-medium text-[#566276] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.06)] transition-colors"
            >
              + Context
            </button>
          )}
          <ThreeDotMenu items={menuItems} />
        </div>
      </div>
    </BlockShell>
  )
}

// ── Task Block ─────────────────────────────────────────────────────────────────
export function TaskBlock({
  item,
  onEdit,
  onMove,
  onOpen,
}: {
  item: Item
  onEdit: (i: Item) => void
  onMove: (i: Item) => void
  onOpen: (i: Item) => void
}) {
  const { toggleTaskItem, addTaskChecklistItem, removeTaskChecklistItem } = useApp()
  const [newLabel, setNewLabel] = useState('')
  const [addingItem, setAddingItem] = useState(false)
  const c = item.content as TaskContent
  const menuItems = useBlockMenu(item, onEdit, onMove, onOpen)

  const done = c.items.filter(t => t.done).length
  const total = c.items.length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  const allDone = total > 0 && done === total

  return (
    <BlockShell onClick={() => onOpen(item)}>
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[rgba(255,255,255,0.05)]">
        <div className="w-7 h-7 rounded-lg bg-[rgba(6,182,212,0.1)] flex items-center justify-center text-cyan-400 shrink-0">
          <ICheck />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-[13px] font-semibold text-[#dce3ee]">{item.title}</div>
            {allDone && <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-400/10 text-emerald-400 border border-emerald-400/20">Completed</span>}
          </div>
          <div className="flex items-center gap-3 mt-1.5">
            <div className="flex-1 h-1 rounded-full bg-[rgba(255,255,255,0.05)]">
              <div className="h-full rounded-full bg-[#d6ad3a] transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[10px] font-mono text-[#374153] shrink-0">{done}/{total} · {pct}%</span>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
          <ThreeDotMenu items={menuItems} />
        </div>
      </div>
      <div className="px-4 py-3 space-y-1.5" onClick={e => e.stopPropagation()}>
        {c.items.map(t => (
          <div key={t.id} className="flex items-center gap-2 group/task">
            <button
              onClick={() => toggleTaskItem(item.id, t.id)}
              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${t.done ? 'bg-emerald-400/20 border-emerald-400/40 text-emerald-400' : 'border-[rgba(255,255,255,0.12)] hover:border-[rgba(255,255,255,0.2)]'}`}
            >
              {t.done && <svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M1 4l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </button>
            <span className={`text-[12px] flex-1 ${t.done ? 'text-[#374153] line-through' : 'text-[#aab4c3]'}`}>{t.label}</span>
            <button
              onClick={() => removeTaskChecklistItem(item.id, t.id)}
              className="opacity-0 group-hover/task:opacity-100 text-[#374153] hover:text-red-400 transition-all text-[11px]"
            >
              ✕
            </button>
          </div>
        ))}
        {addingItem ? (
          <div className="flex items-center gap-2 mt-1">
            <div className="w-4 h-4 shrink-0" />
            <input
              autoFocus
              value={newLabel}
              onChange={e => setNewLabel(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && newLabel.trim()) {
                  addTaskChecklistItem(item.id, newLabel.trim())
                  setNewLabel('')
                  setAddingItem(false)
                }
                if (e.key === 'Escape') { setNewLabel(''); setAddingItem(false) }
              }}
              placeholder="New item…"
              className="flex-1 bg-transparent border-b border-[rgba(255,255,255,0.1)] text-[12px] text-[#dce3ee] placeholder-[#374153] focus:outline-none focus:border-[#d6ad3a] pb-0.5"
            />
          </div>
        ) : (
          <button
            onClick={() => setAddingItem(true)}
            className="flex items-center gap-1.5 text-[11px] text-[#374153] hover:text-[#566276] transition-colors mt-1"
          >
            <span className="text-[14px]">+</span> Add item
          </button>
        )}
      </div>
    </BlockShell>
  )
}

// ── Note Block ─────────────────────────────────────────────────────────────────
export function NoteBlock({
  item,
  onEdit,
  onMove,
  onOpen,
}: {
  item: Item
  onEdit: (i: Item) => void
  onMove: (i: Item) => void
  onOpen: (i: Item) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const c = item.content as NoteContent
  const menuItems = useBlockMenu(item, onEdit, onMove, onOpen)

  return (
    <BlockShell onClick={() => setExpanded(e => !e)}>
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="w-7 h-7 rounded-lg bg-[rgba(255,255,255,0.05)] flex items-center justify-center text-[#8f9aab] shrink-0">
          <INote />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-[13px] font-semibold text-[#dce3ee]">{item.title}</div>
            {(c.elements?.length ?? 0) > 0 && <span className="text-[9px] px-1.5 py-0.5 rounded border border-[rgba(214,173,58,.2)] text-[#8fb7e8]">DRAWING</span>}
          </div>
          {!expanded && (
            <p className="text-[12px] text-[#566276] mt-0.5 truncate">
              {c.text.replace(/[#*`]/g, '').slice(0, 80)}…
            </p>
          )}
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            {item.tags.map(t => <Tag key={t} label={t} />)}
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
          <ThreeDotMenu items={menuItems} />
        </div>
      </div>
      {expanded && (
        <div className="px-4 pb-4 border-t border-[rgba(255,255,255,0.05)] pt-3">
          {(c.elements?.length ?? 0) > 0
            ? <SmartNoteEditor text={c.text} elements={c.elements ?? []} readOnly />
            : <SimpleMarkdown text={c.text} />}
        </div>
      )}
    </BlockShell>
  )
}

// ── Link Block ─────────────────────────────────────────────────────────────────
export function LinkBlock({
  item,
  onEdit,
  onMove,
  onOpen,
}: {
  item: Item
  onEdit: (i: Item) => void
  onMove: (i: Item) => void
  onOpen: (i: Item) => void
}) {
  const { toast } = useApp()
  const c = item.content as LinkContent
  const menuItems = useBlockMenu(item, onEdit, onMove, onOpen)
  let hostname = c.url
  try { hostname = new URL(c.url).hostname } catch {}

  return (
    <BlockShell onClick={() => window.open(c.url, '_blank')}>
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="w-7 h-7 rounded-lg bg-[rgba(214,173,58,0.08)] flex items-center justify-center text-[#d6ad3a] shrink-0">
          <ILink />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold text-[#dce3ee]">{item.title}</div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-[11px] text-[#374153] font-mono">{hostname}</span>
            {item.environment && <EnvBadge env={item.environment} />}
          </div>
          {c.description && <p className="text-[11px] text-[#566276] mt-0.5 truncate">{c.description}</p>}
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
          <button
            onClick={() => window.open(c.url, '_blank')}
            className="p-1.5 rounded-md text-[#374153] hover:text-[#6f7b8e] hover:bg-[rgba(255,255,255,0.05)] transition-colors"
            title="Open link"
          >
            <IExternalLink />
          </button>
          <CopyBtn value={c.url} label="URL" onCopied={() => toast('URL copied')} />
          <ThreeDotMenu items={menuItems} />
        </div>
      </div>
    </BlockShell>
  )
}


// ── Canvas / Board Block ──────────────────────────────────────────────────────
export function CanvasBlock({ item, onEdit, onMove, onOpen }: { item: Item; onEdit:(i:Item)=>void; onMove:(i:Item)=>void; onOpen:(i:Item)=>void }) {
  const c = item.content as CanvasContent
  const menuItems = useBlockMenu(item,onEdit,onMove,onOpen)
  return <BlockShell onClick={()=>onOpen(item)}>
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="w-7 h-7 rounded-lg bg-[rgba(214,173,58,.12)] flex items-center justify-center text-[#8fb7e8] shrink-0"><INote/></div>
      <div className="flex-1 min-w-0"><div className="text-[13px] font-semibold text-[#dce3ee]">{item.title}</div><div className="text-[10px] text-[#374153] font-mono mt-1">Legacy board · edit once to convert into a Note</div></div>
      <div onClick={e=>e.stopPropagation()}><ThreeDotMenu items={menuItems}/></div>
    </div>
  </BlockShell>
}

// ── Generic block dispatcher ───────────────────────────────────────────────────
export function AnyBlock({
  item,
  onEdit,
  onMove,
  onOpen,
}: {
  item: Item
  onEdit: (i: Item) => void
  onMove: (i: Item) => void
  onOpen: (i: Item) => void
}) {
  const props = { item, onEdit, onMove, onOpen }
  switch (item.type) {
    case 'command': return <CommandBlock {...props} />
    case 'credential': return <CredentialBlock {...props} />
    case 'problem': return <ProblemBlock {...props} />
    case 'prompt': return <PromptBlock {...props} />
    case 'task': return <TaskBlock {...props} />
    case 'note': return <NoteBlock {...props} />
    case 'link': return <LinkBlock {...props} />
    case 'canvas': return <CanvasBlock {...props} />
    default: return null
  }
}
