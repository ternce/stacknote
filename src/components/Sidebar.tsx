import { useState } from 'react'
import { useApp } from '../store'
import type { Project } from '../types'
import { ISearch, IPlus, IArchive, ISettings, ISnippet, INote } from '../icons'

type SidebarView = 'project' | 'archive' | 'settings' | 'snippets' | 'scratchpad' | 'ssh'

interface SidebarProps {
  activeProjectId: string
  setActiveProjectId: (id: string) => void
  currentView: SidebarView
  setCurrentView: (v: SidebarView) => void
  onNewProject: () => void
  onSearch: () => void
}

export function Sidebar({
  activeProjectId,
  setActiveProjectId,
  currentView,
  setCurrentView,
  onNewProject,
  onSearch,
}: SidebarProps) {
  const { workspace } = useApp()
  const { settings, projects } = workspace
  const collapsed = settings.sidebarCollapsed

  return (
    <aside
      className={`flex flex-col shrink-0 h-full bg-[#070a11] border-r border-[rgba(255,255,255,0.06)] transition-all duration-200 ${collapsed ? 'w-14' : 'w-60'}`}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-3.5 py-3.5 border-b border-[rgba(255,255,255,0.06)] shrink-0">
        <div className="w-7 h-7 rounded-lg bg-[rgba(214,173,58,0.08)] border border-[rgba(214,173,58,0.34)] flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(214,173,58,0.05)]">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1.5" y="1.5" width="4.5" height="4.5" rx="1" fill="#e4c85f" fillOpacity="0.95" />
            <rect x="8" y="1.5" width="4.5" height="4.5" rx="1" fill="#6f7b8e" fillOpacity="0.55" />
            <rect x="1.5" y="8" width="4.5" height="4.5" rx="1" fill="#6f7b8e" fillOpacity="0.55" />
            <rect x="8" y="8" width="4.5" height="4.5" rx="1" fill="#e4c85f" fillOpacity="0.95" />
          </svg>
        </div>
        {!collapsed && <div className="min-w-0"><div className="text-[14px] font-semibold text-[#dce3ee] tracking-[0.04em]">STACKNOTE</div><div className="text-[8px] font-mono tracking-[0.18em] text-[#566276]">LOCAL DEV SYSTEM</div></div>}
      </div>

      {/* Search */}
      <div className="px-2.5 pt-3 pb-2">
        <button
          onClick={onSearch}
          title="Search everything (Ctrl+K)"
          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.07)] transition-colors text-[#566276] hover:text-[#6f7b8e] ${collapsed ? 'justify-center' : ''}`}
        >
          <ISearch size={13} />
          {!collapsed && (
            <>
              <span className="text-[12px] flex-1 text-left">Search everything</span>
              <kbd className="text-[9px] font-mono bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] px-1.5 py-0.5 rounded">⌘K</kbd>
            </>
          )}
        </button>
      </div>

      {/* Projects */}
      <div className="px-2.5 pt-1.5 pb-1 flex-1 min-h-0 overflow-y-auto">
        {!collapsed && (
          <div className="text-[9px] font-semibold tracking-widest text-[#374153] uppercase px-1.5 mb-1.5">PROJECT INDEX</div>
        )}
        <div className="space-y-0.5">
          {projects.map((p) => (
            <ProjectItem
              key={p.id}
              project={p}
              active={p.id === activeProjectId && currentView === 'project'}
              collapsed={collapsed}
              onClick={() => { setActiveProjectId(p.id); setCurrentView('project') }}
            />
          ))}
        </div>

        {/* New project */}
        <button
          onClick={onNewProject}
          title="New project (Ctrl+Shift+N)"
          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[#374153] hover:text-[#566276] hover:bg-[rgba(255,255,255,0.04)] transition-colors mt-1 ${collapsed ? 'justify-center' : ''}`}
        >
          <IPlus />
          {!collapsed && <span className="text-[12px]">New project</span>}
        </button>
      </div>

      <div className="mx-2.5 border-t border-[rgba(255,255,255,0.05)]" />

      {/* Global links */}
      <div className="px-2.5 py-1.5 space-y-0.5">
        <SidebarLink
          icon={<ISnippet />}
          label="Global Snippets"
          collapsed={collapsed}
          active={currentView === 'snippets'}
          onClick={() => setCurrentView('snippets')}
        />
        <SidebarLink
          icon={<INote />}
          label="Scratchpad"
          collapsed={collapsed}
          active={currentView === 'scratchpad'}
          onClick={() => setCurrentView('scratchpad')}
        />
        <SidebarLink
          icon={<span className="font-mono text-[11px]">&gt;_</span>}
          label="SSH Connections"
          collapsed={collapsed}
          active={currentView === 'ssh'}
          onClick={() => setCurrentView('ssh')}
        />
        <SidebarLink
          icon={<IArchive />}
          label="Archive"
          collapsed={collapsed}
          active={currentView === 'archive'}
          onClick={() => setCurrentView('archive')}
        />
        <SidebarLink
          icon={<ISettings />}
          label="Settings"
          collapsed={collapsed}
          active={currentView === 'settings'}
          onClick={() => setCurrentView('settings')}
        />
      </div>

      {/* Workspace indicator */}
      <div className="px-2.5 py-3 border-t border-[rgba(255,255,255,0.05)]">
        <div className={`flex items-center gap-2 ${collapsed ? 'justify-center' : 'px-1'}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_5px_rgba(52,211,153,0.7)]" />
          {!collapsed && <span className="text-[9px] font-mono tracking-[0.13em] text-[#566276]">LOCAL // READY</span>}
        </div>
      </div>
    </aside>
  )
}

function ProjectItem({
  project,
  active,
  collapsed,
  onClick,
}: {
  project: Project
  active: boolean
  collapsed: boolean
  onClick: () => void
}) {
  const [showTooltip, setShowTooltip] = useState(false)

  return (
    <div
      className="relative"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <button
        onClick={onClick}
        className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-left transition-colors ${active ? 'bg-[linear-gradient(90deg,rgba(214,173,58,0.09),rgba(56,119,189,0.035))] text-[#dce3ee] border-l border-l-[rgba(214,173,58,.65)]' : 'text-[#566276] hover:text-[#8f9aab] hover:bg-[rgba(255,255,255,0.04)]'} ${collapsed ? 'justify-center' : ''}`}
      >
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: project.color }} />
        {!collapsed && <span className="text-[13px] font-medium flex-1 truncate">{project.name}</span>}
        {!collapsed && active && <span className="w-1 h-1 rounded-full shrink-0" style={{ background: project.color }} />}
      </button>
      {collapsed && showTooltip && (
        <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 z-50 bg-[#101621] border border-[rgba(255,255,255,0.1)] rounded-lg px-2.5 py-1.5 text-[12px] text-[#dce3ee] whitespace-nowrap shadow-xl pointer-events-none">
          {project.name}
        </div>
      )}
    </div>
  )
}

function SidebarLink({
  icon,
  label,
  collapsed,
  active,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  collapsed: boolean
  active: boolean
  onClick: () => void
}) {
  const [showTooltip, setShowTooltip] = useState(false)
  return (
    <div
      className="relative"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <button
        onClick={onClick}
        className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md transition-colors ${active ? 'text-[#dce3ee] bg-[rgba(80,102,132,0.10)] border-l border-l-[rgba(56,119,189,.65)]' : 'text-[#374153] hover:text-[#6f7b8e] hover:bg-[rgba(255,255,255,0.04)]'} ${collapsed ? 'justify-center' : ''}`}
      >
        <span className="shrink-0">{icon}</span>
        {!collapsed && <span className="text-[13px]">{label}</span>}
      </button>
      {collapsed && showTooltip && (
        <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 z-50 bg-[#101621] border border-[rgba(255,255,255,0.1)] rounded-lg px-2.5 py-1.5 text-[12px] text-[#dce3ee] whitespace-nowrap shadow-xl pointer-events-none">
          {label}
        </div>
      )}
    </div>
  )
}
