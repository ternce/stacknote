import { useState, useEffect, useCallback, useRef } from 'react'
import { AppProvider, useApp } from './store'
import type { Item, ItemType, Tab, Env } from './types'
import { Sidebar } from './components/Sidebar'
import { AnyBlock, CommandBlock, CredentialBlock, ProblemBlock, PromptBlock, TaskBlock, NoteBlock, LinkBlock } from './components/blocks'
import { ItemModal, ProjectModal, ConfirmModal, MoveModal, DetailModal } from './components/modals'
import { CommandPalette } from './components/CommandPalette'
import { ToastContainer } from './components/Toast'
import { ArchiveView, GlobalSnippetsView, SettingsView, ScratchpadView, ProjectContextPanel, ProjectResumePanel, SshConnectionsView } from './components/views'
import { EmptyState, EnvBadge, Tag, CopyBtn, relativeTime } from './components/atoms'
import { ITerminal, IKey, IBug, ISparkle, ICheck, INote, ILink, IPin, IStar, IMenu, IPlus, IMore, IEdit, ITrash } from './icons'
import type { CommandContent, LinkContent } from './types'

type AppView = 'project' | 'archive' | 'settings' | 'snippets' | 'scratchpad' | 'ssh'

const TABS: Tab[] = ['Overview', 'Notes', 'Commands', 'Credentials', 'Problems', 'Prompts', 'Tasks']

const EMPTY_STATES: Record<Tab, { icon: React.ReactNode; title: string; subtitle: string; action: string; type: ItemType }> = {
  Overview: { icon: <INote />, title: 'Nothing here', subtitle: 'Start adding items', action: 'Add item', type: 'note' },
  Notes: { icon: <INote />, title: 'No notes yet', subtitle: 'Save implementation notes and documentation.', action: 'Add note', type: 'note' },
  Commands: { icon: <ITerminal />, title: 'No commands yet', subtitle: 'Save commands you repeatedly search for.', action: 'Add command', type: 'command' },
  Credentials: { icon: <IKey />, title: 'No credentials saved', subtitle: 'Store DB credentials, API keys, and server access.', action: 'Add credential', type: 'credential' },
  Problems: { icon: <IBug />, title: 'No problems logged', subtitle: 'Track bugs and their solutions.', action: 'Add problem', type: 'problem' },
  Prompts: { icon: <ISparkle />, title: 'No prompts saved', subtitle: 'Store AI prompts for this project.', action: 'Add prompt', type: 'prompt' },
  Tasks: { icon: <ICheck />, title: 'No tasks yet', subtitle: 'Track implementation stages and checklists.', action: 'Add task', type: 'task' },
}

const TAB_TYPES: Record<Tab, ItemType | null> = {
  Overview: null,
  Notes: 'note',
  Commands: 'command',
  Credentials: 'credential',
  Problems: 'problem',
  Prompts: 'prompt',
  Tasks: 'task',
}

function QuickAccessCard({ item, onOpen, onLeft, onRight }: { item: Item; onOpen: (i: Item) => void; onLeft?:()=>void; onRight?:()=>void }) {
  const { pinItem, toast } = useApp()
  const getIcon = () => {
    switch (item.type) {
      case 'command': return <ITerminal />
      case 'credential': return <IKey />
      case 'prompt': return <ISparkle />
      case 'task': return <ICheck />
      case 'note': return <INote />
      case 'link': return <ILink />
      case 'canvas': return <INote />
      default: return <INote />
    }
  }
  const getCopyValue = () => {
    if (item.type === 'command') return (item.content as CommandContent).command
    if (item.type === 'link') return (item.content as LinkContent).url
    return null
  }
  const copyVal = getCopyValue()

  return (
    <div
      className="group relative flex flex-col gap-2 p-3 rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.11)] hover:bg-[#0d121c] transition-all cursor-pointer"
      onClick={() => onOpen(item)}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="w-6 h-6 rounded-md bg-[rgba(255,255,255,0.05)] flex items-center justify-center text-[#6f7b8e]">{getIcon()}</div>
        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5" onClick={e => e.stopPropagation()}>
          {copyVal && <CopyBtn value={copyVal} onCopied={() => toast('Copied')} />}
          {onLeft && <button onClick={onLeft} className="p-1 rounded text-[#374153] hover:text-[#6f7b8e] text-[11px]" title="Move left">←</button>}
          {onRight && <button onClick={onRight} className="p-1 rounded text-[#374153] hover:text-[#6f7b8e] text-[11px]" title="Move right">→</button>}
          <button onClick={() => pinItem(item.id, false)} className="p-1 rounded text-[#374153] hover:text-[#6f7b8e] text-[11px] transition-colors" title="Unpin">✕</button>
        </div>
      </div>
      <div>
        <div className="text-[12px] font-medium text-[#d0d8e4] leading-tight">{item.title}</div>
        <div className="text-[10px] text-[#374153] font-mono mt-0.5 capitalize">{item.type}{item.environment ? ` · ${item.environment}` : ''}</div>
      </div>
    </div>
  )
}

function ProjectMenuDropdown({ projectId, onEdit, onDelete }: { projectId: string; onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => {
      const target = e.target as Node | null
      if (target && menuRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={e => { e.stopPropagation(); setOpen(o => !o) }}
        className="w-7 h-7 rounded-md flex items-center justify-center text-[#374153] hover:text-[#6f7b8e] hover:bg-[rgba(255,255,255,0.05)] transition-colors"
      >
        <IMore />
      </button>
      {open && (
        <div className="absolute right-0 top-8 z-50 w-48 bg-[#101621] border border-[rgba(255,255,255,0.1)] rounded-xl shadow-2xl overflow-hidden py-1">
          {[
            { label: 'Edit project', onClick: onEdit },
            { label: 'Delete project', onClick: onDelete, danger: true },
          ].map((item, i) => (
            <button
              key={i}
              onClick={() => { item.onClick(); setOpen(false) }}
              className={`w-full flex items-center gap-2 text-left px-3 py-2 text-[12px] transition-colors ${item.danger ? 'text-red-400 hover:bg-red-400/10' : 'text-[#aab4c3] hover:bg-[rgba(255,255,255,0.06)] hover:text-[#dce3ee]'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Inner app (needs context) ──────────────────────────────────────────────────
function InnerApp() {
  const { workspace, updateSettings, updateItem, deleteProject, toast } = useApp()
  const { projects, items, settings } = workspace

  // routing
  const [currentView, setCurrentView] = useState<AppView>('project')
  const [activeProjectId, setActiveProjectId] = useState(projects[0]?.id ?? '')
  const [activeTab, setActiveTab] = useState<Tab>('Overview')
  const [activeEnv, setActiveEnv] = useState<Env>('PROD')
  const [tagFilter, setTagFilter] = useState<string | null>(null)

  // modals
  const [showItemModal, setShowItemModal] = useState(false)
  const [editItem, setEditItem] = useState<Item | null>(null)
  const [detailItem, setDetailItem] = useState<Item | null>(null)
  const [moveItem, setMoveItemState] = useState<Item | null>(null)
  const [showProjectModal, setShowProjectModal] = useState(false)
  const [editProject, setEditProject] = useState<typeof projects[0] | null>(null)
  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null)
  const [showPalette, setShowPalette] = useState(false)
  const [initialItemType, setInitialItemType] = useState<ItemType | undefined>()
  const [starred, setStarred] = useState(false)

  const project = projects.find(p => p.id === activeProjectId)

  // Keep routing valid after native hydration, project deletion, or workspace import.
  useEffect(() => {
    if (projects.length === 0) {
      if (activeProjectId) setActiveProjectId('')
      return
    }
    if (!projects.some(p => p.id === activeProjectId)) {
      setActiveProjectId(projects[0].id)
      setCurrentView('project')
    }
  }, [projects, activeProjectId])

  // keyboard shortcuts
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); setShowPalette(true) }
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') { e.preventDefault(); openNewItem() }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'Space') { e.preventDefault(); setCurrentView('scratchpad') }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'N') { e.preventDefault(); setShowProjectModal(true) }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        // Ctrl+S — handled inside modals; block browser save
        if (showItemModal || showProjectModal) e.preventDefault()
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [showItemModal, showProjectModal])

  const openNewItem = (type?: ItemType) => {
    setInitialItemType(type)
    setEditItem(null)
    setShowItemModal(true)
  }

  const handleEditItem = (item: Item) => {
    setEditItem(item)
    setInitialItemType(undefined)
    setShowItemModal(true)
  }

  const handleMoveItem = (item: Item) => setMoveItemState(item)

  // filter project items
  const projectItems = items.filter(i => i.projectId === activeProjectId && !i.archived)

  const envFilteredItems = projectItems.filter(i => {
    if (!activeEnv) return true
    return i.environment === null || i.environment === activeEnv
  })

  const tagFilteredItems = tagFilter
    ? envFilteredItems.filter(i => i.tags.includes(tagFilter))
    : envFilteredItems

  const getTabItems = (tab: Tab): Item[] => {
    const type = TAB_TYPES[tab]
    if (!type) return tagFilteredItems.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    if (tab === 'Notes') return tagFilteredItems.filter(i => i.type === 'note' || i.type === 'canvas').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    return tagFilteredItems.filter(i => i.type === type).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  const pinnedItems = projectItems.filter(i => i.pinned).sort((a,b)=>(a.quickOrder ?? 9999)-(b.quickOrder ?? 9999) || b.updatedAt.localeCompare(a.updatedAt))
  const pinnedGroups = [...new Set(pinnedItems.map(i => i.quickGroup?.trim() || 'General'))]
  const movePinned = (item:Item, direction:-1|1) => { const group=item.quickGroup?.trim()||'General'; const arr=pinnedItems.filter(i=>(i.quickGroup?.trim()||'General')===group); const idx=arr.findIndex(i=>i.id===item.id); const next=idx+direction; if(idx<0||next<0||next>=arr.length)return; const normalized=arr.map((x,i)=>({...x,quickOrder:i})); const a=normalized[idx], b=normalized[next]; updateItem(a.id,{quickOrder:next}); updateItem(b.id,{quickOrder:idx}) }
  const recentItems = tagFilteredItems.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 10)

  const handleDeleteProject = () => {
    if (deleteProjectId) {
      deleteProject(deleteProjectId)
      const remaining = projects.filter(p => p.id !== deleteProjectId)
      if (remaining.length > 0) setActiveProjectId(remaining[0].id)
      setDeleteProjectId(null)
    }
  }

  const allTags = [...new Set(tagFilteredItems.flatMap(i => i.tags))]

  return (
    <div
      className="flex h-screen w-screen overflow-hidden"
      style={{
        background: '#05070d',
        color: '#dce3ee',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <Sidebar
        activeProjectId={activeProjectId}
        setActiveProjectId={(id) => { setActiveProjectId(id); setCurrentView('project'); setActiveTab('Overview'); setTagFilter(null) }}
        currentView={currentView}
        setCurrentView={setCurrentView}
        onNewProject={() => { setEditProject(null); setShowProjectModal(true) }}
        onSearch={() => setShowPalette(true)}
      />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* ── Archive / Settings / Snippets views ── */}
        {currentView === 'archive' && <ArchiveView />}
        {currentView === 'settings' && <SettingsView />}
        {currentView === 'scratchpad' && <ScratchpadView />}
        {currentView === 'ssh' && <SshConnectionsView onEdit={handleEditItem} onNew={() => openNewItem('credential')} />}
        {currentView === 'snippets' && (
          <GlobalSnippetsView onEdit={handleEditItem} onMove={handleMoveItem} />
        )}

        {/* ── Project view ── */}
        {currentView === 'project' && project && (
          <>
            {/* Project header */}
            <div className="px-6 pt-4 pb-0 border-b border-[rgba(255,255,255,0.06)] shrink-0 bg-[#05070d]">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed })}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-[#374153] hover:text-[#6f7b8e] hover:bg-[rgba(255,255,255,0.05)] transition-colors"
                  >
                    <IMenu />
                  </button>
                  <div>
                    <h1 className="text-[19px] font-semibold text-[#dce3ee] leading-tight tracking-tight">{project.name}</h1>
                    <p className="text-[11px] text-[#374153] font-mono mt-0.5">{project.stack.join(' · ')}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Env selector */}
                  <div className="flex items-center gap-0.5 p-1 rounded-lg bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)]">
                    {(['DEV', 'STAGE', 'PROD'] as Env[]).map(env => (
                      <EnvBadge key={env!} env={env} active={activeEnv === env} onClick={() => setActiveEnv(env)} />
                    ))}
                  </div>
                  <button
                    onClick={() => setStarred(s => !s)}
                    className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-[rgba(255,255,255,0.05)] ${starred ? 'text-amber-400' : 'text-[#374153] hover:text-[#6f7b8e]'}`}
                  >
                    <IStar active={starred} />
                  </button>
                  <ProjectMenuDropdown
                    projectId={project.id}
                    onEdit={() => { setEditProject(project); setShowProjectModal(true) }}
                    onDelete={() => setDeleteProjectId(project.id)}
                  />
                  <button
                    onClick={() => openNewItem(TAB_TYPES[activeTab] ?? undefined)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d6ad3a] text-white text-[12px] font-medium hover:bg-[#e3bf55] transition-colors shadow-[0_0_10px_rgba(214,173,58,0.25)]"
                  >
                    <IPlus /> Add
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-0.5 -mb-px">
                {TABS.map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3.5 py-2 text-[12px] font-medium border-b-2 transition-colors ${activeTab === tab ? 'text-[#dce3ee] border-[#d6ad3a]' : 'text-[#374153] border-transparent hover:text-[#6f7b8e]'}`}
                  >
                    {tab}
                    {tab !== 'Overview' && TAB_TYPES[tab] && (
                      <span className="ml-1.5 text-[10px] text-[#283140]">
                        {getTabItems(tab).length || ''}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Tag filter banner */}
            {tagFilter && (
              <div className="mx-6 mt-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-[rgba(214,173,58,0.08)] border border-[rgba(214,173,58,0.2)]">
                <span className="text-[12px] text-[#8fb7e8]">Filtered by #{tagFilter}</span>
                <button onClick={() => setTagFilter(null)} className="ml-auto text-[11px] text-[#566276] hover:text-[#6f7b8e] transition-colors">Clear ✕</button>
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-7">
              {/* ── OVERVIEW ── */}
              {activeTab === 'Overview' && (
                <>
                  {/* Project Resume / Where was I? */}
                  <section>
                    <ProjectResumePanel projectId={activeProjectId} />
                  </section>

                  {/* Quick Access */}
                  <section>
                    <h2 className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#374153] mb-3">
                      Quick Access — pinned
                    </h2>
                    {pinnedItems.length > 0 ? (
                      <div className="space-y-4">
                        {pinnedGroups.map(group => { const groupItems=pinnedItems.filter(i=>(i.quickGroup?.trim()||'General')===group); return <div key={group}><div className="text-[10px] text-[#566276] font-mono mb-2">{group}</div><div className="grid grid-cols-6 gap-2">{groupItems.slice(0,12).map((item,idx)=><QuickAccessCard key={item.id} item={item} onOpen={setDetailItem} onLeft={idx>0?()=>movePinned(item,-1):undefined} onRight={idx<groupItems.length-1?()=>movePinned(item,1):undefined}/>)}</div></div>})}
                      </div>
                    ) : (
                      <div className="px-4 py-3 rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] text-[12px] text-[#374153]">
                        No pinned items yet. Pin items using the 📌 button to add them here.
                      </div>
                    )}
                  </section>

                  {/* All tags */}
                  {allTags.length > 0 && (
                    <section>
                      <h2 className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#374153] mb-2">Filter by tag</h2>
                      <div className="flex flex-wrap gap-1.5">
                        {allTags.map(t => (
                          <Tag
                            key={t}
                            label={t}
                            onClick={() => setTagFilter(tagFilter === t ? null : t)}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Recent */}
                  <section>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#374153]">Recent</h2>
                      {recentItems.length > 5 && (
                        <button className="text-[11px] text-[#374153] hover:text-[#6f7b8e] transition-colors">View all</button>
                      )}
                    </div>
                    {recentItems.length > 0 ? (
                      <div className="space-y-2.5">
                        {recentItems.map(item => (
                          <AnyBlock
                            key={item.id}
                            item={item}
                            onEdit={handleEditItem}
                            onMove={handleMoveItem}
                            onOpen={setDetailItem}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="px-4 py-6 rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] text-center text-[12px] text-[#374153]">
                        No items yet. Add your first item using the + Add button.
                      </div>
                    )}
                  </section>

                  {/* Project context */}
                  <section>
                    <ProjectContextPanel projectId={activeProjectId} />
                  </section>
                </>
              )}

              {/* ── OTHER TABS ── */}
              {activeTab !== 'Overview' && (() => {
                const tabItems = getTabItems(activeTab)
                const es = EMPTY_STATES[activeTab]
                if (tabItems.length === 0) {
                  return (
                    <EmptyState
                      icon={es.icon}
                      title={es.title}
                      subtitle={es.subtitle}
                      action={es.action}
                      onAction={() => openNewItem(es.type)}
                    />
                  )
                }
                // Special: Problems tab has status filter
                if (activeTab === 'Problems') {
                  return <ProblemsTab items={tabItems} onEdit={handleEditItem} onMove={handleMoveItem} onOpen={setDetailItem} />
                }
                return (
                  <div className="space-y-2.5">
                    {tabItems.map(item => (
                      <AnyBlock key={item.id} item={item} onEdit={handleEditItem} onMove={handleMoveItem} onOpen={setDetailItem} />
                    ))}
                  </div>
                )
              })()}
            </div>
          </>
        )}

        {currentView === 'project' && !project && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <p className="text-[14px] text-[#374153] mb-3">No projects yet</p>
              <button
                onClick={() => setShowProjectModal(true)}
                className="px-4 py-2 rounded-lg bg-[#d6ad3a] text-white text-[13px] font-medium hover:bg-[#e3bf55] transition-colors"
              >
                Create first project
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating add */}
      <button
        onClick={() => openNewItem()}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#d6ad3a] text-white text-[13px] font-medium shadow-[0_8px_24px_rgba(214,173,58,0.35)] hover:bg-[#e3bf55] hover:shadow-[0_8px_32px_rgba(214,173,58,0.45)] transition-all"
      >
        <IPlus /> Add note
        <kbd className="text-[10px] font-mono opacity-60 bg-white/10 px-1.5 py-0.5 rounded ml-0.5">⌃N</kbd>
      </button>

      {/* Modals */}
      {showItemModal && (
        <ItemModal
          projectId={activeProjectId}
          initialItem={editItem ?? undefined}
          initialType={initialItemType}
          onClose={() => { setShowItemModal(false); setEditItem(null); setInitialItemType(undefined) }}
        />
      )}
      {showProjectModal && (
        <ProjectModal
          initialProject={editProject ?? undefined}
          onClose={() => { setShowProjectModal(false); setEditProject(null) }}
          onCreated={(id) => { setActiveProjectId(id); setCurrentView('project') }}
        />
      )}
      {detailItem && (
        <DetailModal
          item={detailItem}
          onClose={() => setDetailItem(null)}
          onEdit={(i) => { setDetailItem(null); handleEditItem(i) }}
        />
      )}
      {moveItem && (
        <MoveModal item={moveItem} onClose={() => setMoveItemState(null)} />
      )}
      {deleteProjectId && (
        <ConfirmModal
          title={`Delete "${projects.find(p => p.id === deleteProjectId)?.name}"?`}
          body="This project and all its local notes will be permanently removed."
          confirmLabel="Delete project"
          onConfirm={handleDeleteProject}
          onClose={() => setDeleteProjectId(null)}
        />
      )}
      {showPalette && (
        <CommandPalette
          onClose={() => setShowPalette(false)}
          onNewItem={(type) => { setShowPalette(false); openNewItem(type as ItemType) }}
          onNavigate={(view) => { setCurrentView(view as AppView); setShowPalette(false) }}
          onSwitchProject={(id) => { setActiveProjectId(id); setCurrentView('project'); setShowPalette(false) }}
          onOpenItem={(item) => setDetailItem(item)}
        />
      )}

      <ToastContainer />
    </div>
  )
}

// ── Problems tab with status filter ───────────────────────────────────────────
function ProblemsTab({ items, onEdit, onMove, onOpen }: {
  items: Item[]
  onEdit: (i: Item) => void
  onMove: (i: Item) => void
  onOpen: (i: Item) => void
}) {
  const [filter, setFilter] = useState<'all' | 'open' | 'investigating' | 'solved'>('all')
  const filtered = filter === 'all' ? items : items.filter(i => (i.content as { status: string }).status === filter)

  return (
    <div>
      <div className="flex gap-1 mb-4">
        {(['all', 'open', 'investigating', 'solved'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-md text-[11px] font-medium border transition-colors capitalize ${filter === f ? 'bg-[rgba(214,173,58,0.15)] border-[rgba(214,173,58,0.4)] text-[#dce3ee]' : 'border-[rgba(255,255,255,0.06)] text-[#374153] hover:text-[#6f7b8e]'}`}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="space-y-2.5">
        {filtered.map(item => (
          <AnyBlock key={item.id} item={item} onEdit={onEdit} onMove={onMove} onOpen={onOpen} />
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-10 text-[12px] text-[#374153]">No {filter} problems</div>
        )}
      </div>
    </div>
  )
}

// ── Root ──────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AppProvider>
      <InnerApp />
    </AppProvider>
  )
}
