import { useState, useEffect, useRef, useMemo } from 'react'
import type { Item, CommandContent, CredentialContent, PromptContent, LinkContent } from '../types'
import { useApp } from '../store'
import { ISearch, ITerminal, IKey, IBug, ISparkle, ICheck, INote, ILink, ISettings, IArchive, ISnippet, IPlus } from '../icons'
import { EnvBadge, Tag } from './atoms'

interface CommandPaletteProps {
  onClose: () => void
  onNewItem: (type?: string) => void
  onNavigate: (view: string) => void
  onSwitchProject: (id: string) => void
  onOpenItem: (item: Item) => void
}

function getItemCopyValue(item: Item): string | null {
  switch (item.type) {
    case 'command': return (item.content as CommandContent).command
    case 'credential': {
      const c = item.content as CredentialContent
      return `postgresql://${c.username}:${c.password}@${c.host}:${c.port}/${c.database ?? 'db'}`
    }
    case 'prompt': return (item.content as PromptContent).text
    case 'link': return (item.content as LinkContent).url
    default: return null
  }
}

const TYPE_ICON: Record<string, React.ReactNode> = {
  command: <ITerminal />,
  credential: <IKey />,
  problem: <IBug />,
  prompt: <ISparkle />,
  task: <ICheck />,
  note: <INote />,
  link: <ILink />,
}
const TYPE_ICON_BG: Record<string, string> = {
  command: 'text-[#8fb7e8] bg-[rgba(214,173,58,0.12)]',
  credential: 'text-amber-400 bg-amber-400/10',
  problem: 'text-red-400 bg-red-400/10',
  prompt: 'text-violet-400 bg-violet-400/10',
  task: 'text-cyan-400 bg-cyan-400/10',
  note: 'text-[#8f9aab] bg-[rgba(255,255,255,0.05)]',
  link: 'text-[#d6ad3a] bg-[rgba(214,173,58,0.08)]',
}

const APP_ACTIONS = [
  { id: 'new-note', label: 'New Note', icon: <INote />, keywords: ['new', 'note', 'create'] },
  { id: 'new-command', label: 'New Command', icon: <ITerminal />, keywords: ['new', 'command', 'create'] },
  { id: 'new-credential', label: 'New Credential', icon: <IKey />, keywords: ['new', 'credential', 'create'] },
  { id: 'new-project', label: 'New Project', icon: <IPlus />, keywords: ['new', 'project', 'create'] },
  { id: 'go-settings', label: 'Go to Settings', icon: <ISettings />, keywords: ['settings', 'go'] },
  { id: 'go-archive', label: 'Go to Archive', icon: <IArchive />, keywords: ['archive', 'go'] },
  { id: 'go-snippets', label: 'Go to Global Snippets', icon: <ISnippet />, keywords: ['snippets', 'go', 'global'] },
  { id: 'go-scratchpad', label: 'Go to Scratchpad', icon: <INote />, keywords: ['scratchpad', 'quick', 'draft'] },
  { id: 'toggle-sidebar', label: 'Toggle Sidebar', icon: <IMenu />, keywords: ['sidebar', 'toggle'] },
]

function IMenu() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
      <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export function CommandPalette({ onClose, onNewItem, onNavigate, onSwitchProject, onOpenItem }: CommandPaletteProps) {
  const { workspace, toast, updateSettings } = useApp()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  const isActionMode = query.startsWith('>')
  const rawSearch = isActionMode ? query.slice(1).trim().toLowerCase() : query.toLowerCase().trim()
  const tokens = rawSearch.split(/\s+/).filter(Boolean)
  const filters = { type: '', env: '', project: '', tag: '', pinned: false }
  const freeTerms: string[] = []
  tokens.forEach(t => {
    if (t.startsWith('type:')) filters.type = t.slice(5)
    else if (t.startsWith('env:')) filters.env = t.slice(4).toUpperCase()
    else if (t.startsWith('project:')) filters.project = t.slice(8)
    else if (t.startsWith('tag:')) filters.tag = t.slice(4).replace(/^#/, '')
    else if (t === 'pinned:true' || t === 'is:pinned') filters.pinned = true
    else freeTerms.push(t)
  })
  const searchQuery = freeTerms.join(' ')

  const allItems = useMemo(
    () => workspace.items.filter(i => !i.archived),
    [workspace.items]
  )

  type Result =
    | { kind: 'item'; item: Item; projectName: string }
    | { kind: 'project'; project: typeof workspace.projects[0] }
    | { kind: 'action'; action: typeof APP_ACTIONS[0] }

  const results = useMemo((): Result[] => {
    if (!rawSearch) return []

    if (isActionMode) {
      return APP_ACTIONS
        .filter(a => a.keywords.some(k => k.includes(searchQuery)) || a.label.toLowerCase().includes(searchQuery))
        .map(a => ({ kind: 'action' as const, action: a }))
    }

    const out: Result[] = []

    // Projects
    workspace.projects
      .filter(p => p.name.toLowerCase().includes(searchQuery) || p.description.toLowerCase().includes(searchQuery) || p.stack.some(s => s.toLowerCase().includes(searchQuery)))
      .forEach(p => out.push({ kind: 'project', project: p }))

    // Items
    const matchedItems = allItems.filter(i => {
      const project = workspace.projects.find(p => p.id === i.projectId)
      if (filters.type && i.type !== filters.type) return false
      if (filters.env && (i.environment ?? '').toUpperCase() !== filters.env) return false
      if (filters.project && !(project?.name.toLowerCase().includes(filters.project))) return false
      if (filters.tag && !i.tags.some(t => t.toLowerCase().includes(filters.tag))) return false
      if (filters.pinned && !i.pinned) return false
      if (!searchQuery) return true
      const inTitle = i.title.toLowerCase().includes(searchQuery)
      const inTags = i.tags.some(t => t.toLowerCase().includes(searchQuery))
      let inContent = false
      if (i.type === 'note') inContent = (i.content as { text: string }).text.toLowerCase().includes(searchQuery)
      if (i.type === 'command') inContent = (i.content as CommandContent).command.toLowerCase().includes(searchQuery)
      if (i.type === 'prompt') inContent = (i.content as PromptContent).text.toLowerCase().includes(searchQuery)
      if (i.type === 'link') inContent = (i.content as LinkContent).url.toLowerCase().includes(searchQuery)
      return inTitle || inTags || inContent
    })

    matchedItems.forEach(item => {
      const project = workspace.projects.find(p => p.id === item.projectId)
      out.push({ kind: 'item', item, projectName: project?.name ?? 'Global Snippets' })
    })

    return out.slice(0, 20)
  }, [searchQuery, isActionMode, allItems, workspace.projects])

  useEffect(() => { setSelected(0) }, [query])

  const handleSelect = (result: Result) => {
    if (result.kind === 'project') {
      onSwitchProject(result.project.id)
      onClose()
    } else if (result.kind === 'action') {
      const id = result.action.id
      if (id.startsWith('new-')) onNewItem(id.replace('new-', ''))
      else if (id === 'go-settings') onNavigate('settings')
      else if (id === 'go-archive') onNavigate('archive')
      else if (id === 'go-snippets') onNavigate('snippets')
      else if (id === 'go-scratchpad') onNavigate('scratchpad')
      else if (id === 'toggle-sidebar') updateSettings({ sidebarCollapsed: !workspace.settings.sidebarCollapsed })
      onClose()
    } else if (result.kind === 'item') {
      if (result.item.projectId) onSwitchProject(result.item.projectId)
      onOpenItem(result.item)
      onClose()
    }
  }

  const copySelected = () => {
    const r = results[selected]
    if (r?.kind === 'item') {
      const val = getItemCopyValue(r.item)
      if (val) { navigator.clipboard.writeText(val).catch(() => {}); toast('Copied'); onClose() }
    }
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => Math.min(s + 1, results.length - 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(s => Math.max(s - 1, 0)) }
      if (e.key === 'Enter') { e.preventDefault(); if (results[selected]) handleSelect(results[selected]) }
      if (e.ctrlKey && e.key === 'c' && results.length > 0) { e.preventDefault(); copySelected() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [results, selected])

  // Group items by project
  const grouped = useMemo(() => {
    if (isActionMode) return null
    const groups: Map<string, Array<{ kind: 'item'; item: Item; projectName: string } | { kind: 'project'; project: typeof workspace.projects[0] }>> = new Map()
    results.forEach(r => {
      const key = r.kind === 'project' ? '__projects__' : r.kind === 'item' ? r.projectName : ''
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(r as { kind: 'item'; item: Item; projectName: string } | { kind: 'project'; project: typeof workspace.projects[0] })
    })
    return groups
  }, [results, isActionMode])

  let globalIdx = 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[600px] bg-[#0b0f18] border border-[rgba(255,255,255,0.12)] rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.6)] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[rgba(255,255,255,0.07)]">
          <div className="text-[#374153]"><ISearch size={16} /></div>
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={isActionMode ? 'Type a command…' : 'Search…  type:credential env:PROD project:inkar tag:db is:pinned'}
            className="flex-1 bg-transparent text-[14px] text-[#dce3ee] placeholder-[#283140] focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-[#374153] hover:text-[#6f7b8e] text-[12px] transition-colors">✕</button>
          )}
          <kbd className="text-[10px] font-mono text-[#374153] bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] px-1.5 py-0.5 rounded shrink-0">Esc</kbd>
        </div>

        {!isActionMode && <div className="flex flex-wrap gap-1 px-4 py-2 border-b border-[rgba(255,255,255,.05)]">{['type:note','type:command','type:credential','env:PROD','is:pinned'].map(f=><button key={f} onClick={()=>setQuery(q => `${q}${q?' ':''}${f}`)} className="px-2 py-0.5 rounded text-[9px] font-mono text-[#566276] bg-[rgba(255,255,255,.03)] border border-[rgba(255,255,255,.06)] hover:text-[#8fb7e8]">{f}</button>)}</div>}

        {/* Results */}
        <div className="max-h-[360px] overflow-y-auto">
          {query === '' && (
            <div className="px-4 py-8 text-center">
              <p className="text-[12px] text-[#374153] mb-2">Search across all your projects</p>
              <p className="text-[11px] text-[#283140]">Type <kbd className="font-mono bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] px-1 rounded">{'>'}</kbd> for app commands</p>
            </div>
          )}

          {query !== '' && results.length === 0 && (
            <div className="px-4 py-8 text-center">
              <p className="text-[12px] text-[#374153]">No results for "{query}"</p>
            </div>
          )}

          {isActionMode && results.map((r, i) => {
            if (r.kind !== 'action') return null
            const isSelected = i === selected
            return (
              <button
                key={r.action.id}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors border-l-2 ${isSelected ? 'bg-[rgba(214,173,58,0.1)] border-[#d6ad3a]' : 'border-transparent hover:bg-[rgba(255,255,255,0.04)]'}`}
                onMouseEnter={() => setSelected(i)}
                onClick={() => handleSelect(r)}
              >
                <div className="w-7 h-7 rounded-lg bg-[rgba(255,255,255,0.05)] flex items-center justify-center text-[#6f7b8e] shrink-0">{r.action.icon}</div>
                <span className={`text-[13px] ${isSelected ? 'text-[#dce3ee]' : 'text-[#aab4c3]'}`}>{r.action.label}</span>
                {isSelected && <kbd className="ml-auto text-[10px] font-mono text-[#566276] bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.08)] px-1.5 py-0.5 rounded">↵</kbd>}
              </button>
            )
          })}

          {!isActionMode && grouped && Array.from(grouped.entries()).map(([groupKey, groupResults]) => {
            const groupLabel = groupKey === '__projects__' ? 'Projects' : groupKey
            return (
              <div key={groupKey}>
                <div className="px-4 pt-3 pb-1.5">
                  <span className="text-[9px] font-bold tracking-[0.12em] text-[#374153] uppercase">{groupLabel}</span>
                </div>
                {groupResults.map(r => {
                  const i = globalIdx++
                  const isSelected = i === selected
                  if (r.kind === 'project') {
                    return (
                      <button
                        key={r.project.id}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors border-l-2 ${isSelected ? 'bg-[rgba(214,173,58,0.1)] border-[#d6ad3a]' : 'border-transparent hover:bg-[rgba(255,255,255,0.04)]'}`}
                        onMouseEnter={() => setSelected(i)}
                        onClick={() => handleSelect(r)}
                      >
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: r.project.color }} />
                        <div className="flex-1 min-w-0">
                          <div className={`text-[13px] font-medium ${isSelected ? 'text-[#dce3ee]' : 'text-[#aab4c3]'}`}>{r.project.name}</div>
                          <div className="text-[10px] text-[#374153] font-mono">{r.project.stack.join(' · ')}</div>
                        </div>
                        {isSelected && <kbd className="text-[10px] font-mono text-[#566276] bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.08)] px-1.5 py-0.5 rounded">↵</kbd>}
                      </button>
                    )
                  }
                  if (r.kind === 'item') {
                    const copyVal = getItemCopyValue(r.item)
                    return (
                      <div
                        key={r.item.id}
                        role="button"
                        onClick={() => handleSelect(r)}
                        className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors border-l-2 ${isSelected ? 'bg-[rgba(214,173,58,0.1)] border-[#d6ad3a]' : 'border-transparent hover:bg-[rgba(255,255,255,0.04)]'}`}
                        onMouseEnter={() => setSelected(i)}
                      >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${TYPE_ICON_BG[r.item.type]}`}>
                          {TYPE_ICON[r.item.type]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`text-[13px] font-medium ${isSelected ? 'text-[#dce3ee]' : 'text-[#aab4c3]'}`}>{r.item.title}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-[#374153] font-mono capitalize">{r.item.type}</span>
                            {r.item.environment && <EnvBadge env={r.item.environment} />}
                            {r.item.tags.slice(0, 2).map(t => <Tag key={t} label={t} />)}
                          </div>
                        </div>
                        {isSelected && copyVal && (
                          <button
                            onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(copyVal).catch(() => {}); toast('Copied'); onClose() }}
                            className="text-[10px] font-mono text-[#566276] bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.08)] px-1.5 py-0.5 rounded hover:text-[#aab4c3] transition-colors shrink-0"
                          >
                            ⌃C copy
                          </button>
                        )}
                      </div>
                    )
                  }
                  return null
                })}
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-5 px-4 py-2.5 border-t border-[rgba(255,255,255,0.06)] bg-[rgba(0,0,0,0.2)]">
          {[
            { key: '↑↓', label: 'Navigate' },
            { key: '↵', label: 'Open' },
            { key: '⌃C', label: 'Copy' },
            { key: 'Esc', label: 'Close' },
          ].map(item => (
            <div key={item.key} className="flex items-center gap-1.5">
              <kbd className="text-[10px] font-mono text-[#374153] bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.07)] px-1.5 py-0.5 rounded">{item.key}</kbd>
              <span className="text-[10px] text-[#283140]">{item.label}</span>
            </div>
          ))}
          <div className="ml-auto text-[10px] text-[#283140] font-mono">{'>'} for commands</div>
        </div>
      </div>
    </div>
  )
}
