import { useState } from 'react'
import type { Item, ProjectContext, ProjectResume, Settings } from '../types'
import { useApp } from '../store'
import { AnyBlock } from './blocks'
import { EmptyState, relativeTime } from './atoms'
import { ItemModal } from './modals'
import { IArchive, ITerminal, INote } from '../icons'

// ── Archive View ───────────────────────────────────────────────────────────────
export function ArchiveView() {
  const { workspace, restoreItem, permanentDeleteItem } = useApp()
  const archived = workspace.items.filter(i => i.archived)
  const [search, setSearch] = useState('')

  const filtered = search
    ? archived.filter(i => i.title.toLowerCase().includes(search.toLowerCase()) || i.tags.some(t => t.toLowerCase().includes(search.toLowerCase())))
    : archived

  const getProjectName = (item: Item) => {
    if (!item.projectId) return 'Global Snippets'
    return workspace.projects.find(p => p.id === item.projectId)?.name ?? 'Unknown'
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-[15px] font-semibold text-[#dce3ee]">Archive</h2>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search archived…"
          className="w-56 bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] rounded-lg px-3 py-1.5 text-[12px] text-[#dce3ee] placeholder-[#283140] focus:outline-none focus:border-[rgba(214,173,58,0.4)] transition-colors"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IArchive />}
          title="Archive is empty"
          subtitle="Archived items will appear here"
        />
      ) : (
        <div className="space-y-2">
          {filtered.map(item => (
            <div key={item.id} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)]">
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium text-[#8f9aab]">{item.title}</div>
                <div className="text-[11px] text-[#374153] font-mono mt-0.5 capitalize">
                  {item.type} · {getProjectName(item)} · {relativeTime(item.updatedAt)}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => restoreItem(item.id)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium text-[#d6ad3a] hover:bg-[rgba(214,173,58,0.1)] transition-colors"
                >
                  Restore
                </button>
                <button
                  onClick={() => permanentDeleteItem(item.id)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium text-red-400 hover:bg-red-400/10 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Global Snippets View ───────────────────────────────────────────────────────
export function GlobalSnippetsView({ onEdit, onMove }: { onEdit: (i: Item) => void; onMove: (i: Item) => void }) {
  const { workspace } = useApp()
  const [showAdd, setShowAdd] = useState(false)
  const [detailItem, setDetailItem] = useState<Item | null>(null)

  const snippets = workspace.items.filter(i => i.projectId === null && !i.archived)

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-[15px] font-semibold text-[#dce3ee]">Global Snippets</h2>
          <p className="text-[11px] text-[#374153] mt-0.5">Reusable commands and templates not tied to a specific project</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d6ad3a] text-white text-[12px] font-medium hover:bg-[#e3bf55] transition-colors"
        >
          + Add snippet
        </button>
      </div>

      {snippets.length === 0 ? (
        <EmptyState
          icon={<ITerminal />}
          title="No snippets yet"
          subtitle="Save reusable commands, notes, or templates here"
          action="Add first snippet"
          onAction={() => setShowAdd(true)}
        />
      ) : (
        <div className="space-y-2">
          {snippets.map(item => (
            <AnyBlock
              key={item.id}
              item={item}
              onEdit={onEdit}
              onMove={onMove}
              onOpen={setDetailItem}
            />
          ))}
        </div>
      )}

      {showAdd && (
        <ItemModal projectId={null} onClose={() => setShowAdd(false)} />
      )}
    </div>
  )
}


// ── Scratchpad View ───────────────────────────────────────────────────────────
export function ScratchpadView() {
  const { workspace, updateSettings, toast, createItem } = useApp()
  const [text, setText] = useState(workspace.settings.scratchpad ?? '')

  const save = () => { updateSettings({ scratchpad: text }); toast('Scratchpad saved') }
  const convert = () => {
    const body = text.trim(); if (!body) return
    const first = body.split('\n')[0].slice(0, 80)
    createItem({ projectId: null, type: 'note', title: first || 'Scratchpad note', environment: null, tags: ['scratchpad'], pinned: false, archived: false, content: { text: body, elements: [] } })
    setText(''); updateSettings({ scratchpad: '' }); toast('Converted to Global Note')
  }

  return <div className="flex-1 flex flex-col overflow-hidden px-6 py-5">
    <div className="flex items-center justify-between mb-4"><div><h2 className="text-[15px] font-semibold text-[#dce3ee]">Scratchpad</h2><p className="text-[11px] text-[#374153] mt-0.5">Fast temporary notes. Save or convert when they become useful.</p></div><div className="flex gap-2"><button onClick={convert} className="px-3 py-1.5 rounded-lg text-[11px] text-[#8fb7e8] border border-[rgba(214,173,58,.2)] hover:bg-[rgba(214,173,58,.1)]">Convert to note</button><button onClick={save} className="px-3 py-1.5 rounded-lg text-[11px] bg-[#d6ad3a] text-white hover:bg-[#e3bf55]">Save</button></div></div>
    <textarea autoFocus value={text} onChange={e=>{setText(e.target.value); updateSettings({scratchpad:e.target.value})}} placeholder="Paste commands, ideas, logs, temporary text…" className="flex-1 min-h-[420px] w-full resize-none rounded-xl bg-[#080c14] border border-[rgba(255,255,255,.08)] p-5 text-[13px] leading-6 text-[#b4bfcd] placeholder:text-[#303b4b] outline-none focus:border-[rgba(214,173,58,.4)] font-mono" />
  </div>
}

// ── Settings View ──────────────────────────────────────────────────────────────
export function SettingsView() {
  const { workspace, updateSettings, exportWorkspace, importWorkspace, resetDemoData, toast } = useApp()
  const { settings } = workspace

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5">
      <h2 className="text-[15px] font-semibold text-[#dce3ee] mb-6">Settings</h2>

      <div className="space-y-8 max-w-[540px]">
        {/* Appearance */}
        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#566276] mb-3">Appearance</h3>
          <div className="rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] overflow-hidden">
            <SettingRow label="Theme" description="Choose your preferred color scheme">
              <div className="flex gap-1">
                {(['dark', 'light', 'system'] as Settings['theme'][]).map(t => (
                  <button
                    key={t}
                    onClick={() => updateSettings({ theme: t })}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-medium border transition-colors capitalize ${settings.theme === t ? 'bg-[rgba(214,173,58,0.15)] border-[rgba(214,173,58,0.4)] text-[#dce3ee]' : 'border-[rgba(255,255,255,0.06)] text-[#374153] hover:text-[#6f7b8e]'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </SettingRow>
            <SettingRow label="Sidebar" description="Toggle sidebar collapse state">
              <Toggle value={settings.sidebarCollapsed} onChange={v => updateSettings({ sidebarCollapsed: v })} />
            </SettingRow>
          </div>
        </section>

        {/* Default environment */}
        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#566276] mb-3">Default Environment</h3>
          <div className="rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] overflow-hidden">
            <SettingRow label="Default environment" description="Used when creating new items">
              <div className="flex gap-1">
                {(['DEV', 'STAGE', 'PROD'] as const).map(e => (
                  <button
                    key={e}
                    onClick={() => updateSettings({ defaultEnvironment: e })}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-mono font-medium border transition-colors ${settings.defaultEnvironment === e ? 'bg-[rgba(214,173,58,0.15)] border-[rgba(214,173,58,0.4)] text-[#dce3ee]' : 'border-[rgba(255,255,255,0.06)] text-[#374153] hover:text-[#6f7b8e]'}`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </SettingRow>
          </div>
        </section>

        {/* Security */}
        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#566276] mb-3">Security</h3>
          <div className="rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] overflow-hidden">
            <SettingRow label="Lock credentials by default" description="Credentials are hidden until revealed">
              <Toggle value={settings.lockCredentials} onChange={v => updateSettings({ lockCredentials: v })} />
            </SettingRow>
            <SettingRow label="Auto-hide revealed passwords" description="Passwords re-mask when you switch items" last>
              <Toggle value={settings.autoHidePasswords} onChange={v => updateSettings({ autoHidePasswords: v })} />
            </SettingRow>
          </div>
        </section>

        {/* Data */}
        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#566276] mb-3">Data</h3>
          <div className="rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] overflow-hidden">
            <SettingRow label="Automatic backups" description="Desktop mode keeps up to 15 daily SQLite backups in Stacknote app-data">
              <span className="text-[10px] text-emerald-400 font-mono">Enabled</span>
            </SettingRow>
            <SettingRow label="Export workspace" description="Download your workspace as JSON">
              <button onClick={exportWorkspace} className="px-3 py-1.5 rounded-md text-[11px] font-medium bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-[#aab4c3] hover:text-[#dce3ee] transition-colors">
                Export JSON
              </button>
            </SettingRow>
            <SettingRow label="Import workspace" description="Restore from a JSON file">
              <button onClick={importWorkspace} className="px-3 py-1.5 rounded-md text-[11px] font-medium bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-[#aab4c3] hover:text-[#dce3ee] transition-colors">
                Import JSON
              </button>
            </SettingRow>
            <SettingRow label="Reset demo data" description="Restore the original demo workspace" last>
              <button
                onClick={() => { if (confirm('Reset all data to demo state?')) resetDemoData() }}
                className="px-3 py-1.5 rounded-md text-[11px] font-medium text-red-400 bg-red-400/10 border border-red-400/20 hover:bg-red-400/15 transition-colors"
              >
                Reset
              </button>
            </SettingRow>
          </div>
        </section>

        {/* About */}
        <section>
          <div className="rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] px-4 py-4 flex items-center justify-between">
            <div>
              <div className="text-[13px] font-medium text-[#dce3ee]">Stacknote</div>
              <div className="text-[11px] text-[#374153] font-mono mt-0.5">v2.0.0 — Local workspace</div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.7)]" />
              <span className="text-[11px] text-[#374153]">Online</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function SettingRow({ label, description, children, last }: {
  label: string
  description: string
  children: React.ReactNode
  last?: boolean
}) {
  return (
    <div className={`flex items-center justify-between px-4 py-3.5 ${!last ? 'border-b border-[rgba(255,255,255,0.05)]' : ''}`}>
      <div>
        <div className="text-[13px] text-[#dce3ee]">{label}</div>
        <div className="text-[11px] text-[#374153] mt-0.5">{description}</div>
      </div>
      <div className="ml-4 shrink-0">{children}</div>
    </div>
  )
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`w-9 h-5 rounded-full transition-colors relative ${value ? 'bg-[#d6ad3a]' : 'bg-[rgba(255,255,255,0.1)]'}`}
    >
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow ${value ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
  )
}

// ── Project Resume / Where was I? ──────────────────────────────────────────────
export function ProjectResumePanel({ projectId }: { projectId: string }) {
  const { workspace, updateProjectResume, toast } = useApp()
  const project = workspace.projects.find(p => p.id === projectId)
  const [editing, setEditing] = useState(false)

  if (!project) return null

  const emptyResume: ProjectResume = {
    currentFocus: '', lastDone: '', nextStep: '', blocker: '', notes: '', updatedAt: project.updatedAt,
  }
  const resume = project.resume ?? emptyResume
  const hasContent = Boolean(resume.currentFocus || resume.lastDone || resume.nextStep || resume.blocker || resume.notes)

  const copyResume = () => {
    const text = [
      `# ${project.name} — Where was I?`,
      resume.currentFocus ? `\n## Current\n${resume.currentFocus}` : '',
      resume.lastDone ? `\n## Last done\n${resume.lastDone}` : '',
      resume.nextStep ? `\n## Next\n${resume.nextStep}` : '',
      resume.blocker ? `\n## Blocker\n${resume.blocker}` : '',
      resume.notes ? `\n## Notes\n${resume.notes}` : '',
    ].filter(Boolean).join('\n')
    navigator.clipboard.writeText(text).catch(() => {})
    toast('Project resume copied')
  }

  if (editing) {
    return <ProjectResumeEditor resume={resume} onSave={(data) => { updateProjectResume(projectId, data); setEditing(false) }} onCancel={() => setEditing(false)} />
  }

  return (
    <div className="rounded-2xl bg-[#090d15] border border-[rgba(214,173,58,0.18)] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[rgba(255,255,255,0.05)] bg-[rgba(214,173,58,0.035)]">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8fb7e8]">Where was I?</span>
            {hasContent && <span className="w-1.5 h-1.5 rounded-full bg-[#d6ad3a]" />}
          </div>
          <div className="text-[10px] text-[#374153] mt-0.5">Quick project resume · updated {relativeTime(resume.updatedAt || project.updatedAt)}</div>
        </div>
        <div className="flex items-center gap-1.5">
          {hasContent && <button onClick={copyResume} className="px-2.5 py-1 rounded-md text-[11px] text-[#566276] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Copy</button>}
          <button onClick={() => setEditing(true)} className="px-2.5 py-1 rounded-md text-[11px] font-medium text-[#d9e8f6] bg-[rgba(214,173,58,0.12)] hover:bg-[rgba(214,173,58,0.2)] transition-colors">{hasContent ? 'Edit' : 'Set resume'}</button>
        </div>
      </div>

      {!hasContent ? (
        <button onClick={() => setEditing(true)} className="w-full px-4 py-4 text-left group hover:bg-[rgba(255,255,255,0.015)] transition-colors">
          <div className="text-[12px] text-[#6f7b8e]">Save where you stopped so you can resume the project in seconds.</div>
          <div className="text-[11px] text-[#374153] mt-1.5 group-hover:text-[#d6ad3a] transition-colors">Current focus · Last done · Next step · Blocker →</div>
        </button>
      ) : (
        <div className="grid grid-cols-3 divide-x divide-[rgba(255,255,255,0.05)]">
          <ResumeCell label="Current" value={resume.currentFocus} placeholder="What are you working on?" />
          <ResumeCell label="Last done" value={resume.lastDone} placeholder="Nothing recorded" />
          <ResumeCell label="Next" value={resume.nextStep} placeholder="What's the next move?" accent />
          {(resume.blocker || resume.notes) && (
            <div className="col-span-3 border-t border-[rgba(255,255,255,0.05)] px-4 py-3 grid grid-cols-2 gap-5">
              {resume.blocker && <div><div className="text-[9px] uppercase tracking-widest font-semibold text-red-400/70 mb-1.5">Blocker</div><div className="text-[12px] text-[#8f9aab] leading-relaxed whitespace-pre-wrap">{resume.blocker}</div></div>}
              {resume.notes && <div><div className="text-[9px] uppercase tracking-widest font-semibold text-[#374153] mb-1.5">Resume note</div><div className="text-[12px] text-[#8f9aab] leading-relaxed whitespace-pre-wrap">{resume.notes}</div></div>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ResumeCell({ label, value, placeholder, accent }: { label: string; value: string; placeholder: string; accent?: boolean }) {
  return (
    <div className="px-4 py-3.5 min-h-[88px]">
      <div className={`text-[9px] uppercase tracking-widest font-semibold mb-2 ${accent ? 'text-[#d6ad3a]' : 'text-[#374153]'}`}>{label}</div>
      <div className={`text-[12px] leading-relaxed whitespace-pre-wrap ${value ? 'text-[#aab4c3]' : 'text-[#283140] italic'}`}>{value || placeholder}</div>
    </div>
  )
}

function ProjectResumeEditor({ resume, onSave, onCancel }: { resume: ProjectResume; onSave: (resume: Partial<ProjectResume>) => void; onCancel: () => void }) {
  const [currentFocus, setCurrentFocus] = useState(resume.currentFocus)
  const [lastDone, setLastDone] = useState(resume.lastDone)
  const [nextStep, setNextStep] = useState(resume.nextStep)
  const [blocker, setBlocker] = useState(resume.blocker)
  const [notes, setNotes] = useState(resume.notes)
  const cls = "w-full bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] rounded-lg px-3 py-2 text-[12px] text-[#dce3ee] placeholder-[#283140] focus:outline-none focus:border-[rgba(214,173,58,0.5)] transition-colors resize-y min-h-[72px]"
  const dirty = currentFocus !== resume.currentFocus || lastDone !== resume.lastDone || nextStep !== resume.nextStep || blocker !== resume.blocker || notes !== resume.notes

  return (
    <div className="rounded-2xl bg-[#090d15] border border-[rgba(214,173,58,0.22)] p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div><div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8fb7e8]">Update project resume</div><div className="text-[10px] text-[#374153] mt-1">Keep this short — it should tell future-you where to continue.</div></div>
        <div className="flex gap-2"><button onClick={onCancel} className="px-3 py-1.5 rounded-lg text-[12px] text-[#566276] hover:text-[#aab4c3]">Cancel</button><button disabled={!dirty} onClick={() => onSave({ currentFocus, lastDone, nextStep, blocker, notes })} className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[#d6ad3a] text-white hover:bg-[#e3bf55] disabled:opacity-40 disabled:cursor-not-allowed">Save resume</button></div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <label className="space-y-1.5"><span className="text-[10px] text-[#566276] uppercase tracking-widest">Current</span><textarea rows={3} value={currentFocus} onChange={e => setCurrentFocus(e.target.value)} className={cls} placeholder="What are you working on right now?" /></label>
        <label className="space-y-1.5"><span className="text-[10px] text-[#566276] uppercase tracking-widest">Last done</span><textarea rows={3} value={lastDone} onChange={e => setLastDone(e.target.value)} className={cls} placeholder="What did you finish last?" /></label>
        <label className="space-y-1.5"><span className="text-[10px] text-[#d6ad3a] uppercase tracking-widest">Next</span><textarea rows={3} value={nextStep} onChange={e => setNextStep(e.target.value)} className={cls} placeholder="Exact next action…" /></label>
        <label className="space-y-1.5"><span className="text-[10px] text-red-400/70 uppercase tracking-widest">Blocker</span><textarea rows={2} value={blocker} onChange={e => setBlocker(e.target.value)} className={cls} placeholder="Anything blocking progress?" /></label>
        <label className="col-span-2 space-y-1.5"><span className="text-[10px] text-[#566276] uppercase tracking-widest">Resume note</span><textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} className={cls} placeholder="Tiny context, decision, branch name, file to open…" /></label>
      </div>
    </div>
  )
}

// ── Project Context Panel ──────────────────────────────────────────────────────
export function ProjectContextPanel({ projectId }: { projectId: string }) {
  const { workspace, updateProjectContext, exportProjectMarkdown, toast } = useApp()
  const project = workspace.projects.find(p => p.id === projectId)
  const [editing, setEditing] = useState(false)

  if (!project) return null

  const ctx = project.context
  const items = workspace.items.filter(i => i.projectId === projectId && !i.archived)

  const buildAIContext = () => {
    const pinnedCmds = items.filter(i => i.type === 'command' && i.pinned)
    const pinnedNotes = items.filter(i => i.type === 'note' && i.pinned)
    const resume = project.resume
    const lines = [
      `# ${project.name}`,
      '',
      resume && (resume.currentFocus || resume.lastDone || resume.nextStep || resume.blocker || resume.notes)
        ? `## Where was I?\n${[
            resume.currentFocus ? `### Current\n${resume.currentFocus}` : '',
            resume.lastDone ? `### Last done\n${resume.lastDone}` : '',
            resume.nextStep ? `### Next\n${resume.nextStep}` : '',
            resume.blocker ? `### Blocker\n${resume.blocker}` : '',
            resume.notes ? `### Resume note\n${resume.notes}` : '',
          ].filter(Boolean).join('\n\n')}`
        : '',
      ctx.summary ? `## Summary\n${ctx.summary}` : '',
      ctx.stack.length ? `## Stack\n${ctx.stack.map(s => `- ${s}`).join('\n')}` : '',
      ctx.architecture ? `## Architecture\n${ctx.architecture}` : '',
      ctx.rules.length ? `## Important Rules\n${ctx.rules.map(r => `- ${r}`).join('\n')}` : '',
      ctx.currentState ? `## Current State\n${ctx.currentState}` : '',
      ctx.currentProblem ? `## Current Problem\n${ctx.currentProblem}` : '',
      ctx.nextTask ? `## Next Task\n${ctx.nextTask}` : '',
      pinnedCmds.length ? `## Useful Commands\n${pinnedCmds.map(c => `### ${c.title}\n\`\`\`\n${(c.content as { command: string }).command}\n\`\`\``).join('\n\n')}` : '',
      pinnedNotes.length ? `## Relevant Notes\n${pinnedNotes.map(n => `### ${n.title}\n${(n.content as { text: string }).text}`).join('\n\n')}` : '',
    ].filter(Boolean).join('\n\n')
    navigator.clipboard.writeText(lines).catch(() => {})
    toast('AI Context copied')
  }

  if (editing) {
    return <ProjectContextEditor project={project} onSave={(ctx) => { updateProjectContext(projectId, ctx); setEditing(false) }} onCancel={() => setEditing(false)} />
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#374153]">Project Context</h3>
        <div className="flex items-center gap-2">
          <button onClick={() => setEditing(true)} className="px-2.5 py-1 rounded-md text-[11px] text-[#566276] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Edit</button>
          <button
            onClick={buildAIContext}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[#d6ad3a] text-white hover:bg-[#e3bf55] transition-colors shadow-[0_0_12px_rgba(214,173,58,0.25)]"
          >
            Copy AI Context
          </button>
          <button
            onClick={() => exportProjectMarkdown(projectId)}
            className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#6f7b8e] bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.07)] hover:text-[#aab4c3] transition-colors"
          >
            Export Markdown
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <CtxCard label="Stack">
          {ctx.stack.length ? (
            <div className="flex flex-wrap gap-1.5">
              {ctx.stack.map(s => <span key={s} className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[rgba(214,173,58,0.1)] text-[#8fb7e8] border border-[rgba(214,173,58,0.15)]">{s}</span>)}
            </div>
          ) : <span className="text-[12px] text-[#283140] italic">Not specified</span>}
        </CtxCard>
        <CtxCard label="Current State">
          <p className="text-[12px] text-[#8f9aab] leading-relaxed">{ctx.currentState || <span className="text-[#283140] italic">Not specified</span>}</p>
        </CtxCard>
        <CtxCard label="Architecture">
          <p className="text-[12px] text-[#8f9aab] leading-relaxed">{ctx.architecture || <span className="text-[#283140] italic">Not specified</span>}</p>
        </CtxCard>
        <CtxCard label="Important Rules">
          {ctx.rules.length ? (
            <ul className="space-y-1">
              {ctx.rules.map((r, i) => <li key={i} className="text-[12px] text-[#8f9aab] flex items-start gap-1.5"><span className="text-[#374153] mt-0.5 shrink-0">•</span>{r}</li>)}
            </ul>
          ) : <span className="text-[12px] text-[#283140] italic">None</span>}
        </CtxCard>
      </div>

      {(ctx.currentProblem || ctx.nextTask) && (
        <div className="rounded-xl bg-[rgba(214,173,58,0.05)] border border-[rgba(214,173,58,0.15)] p-4 space-y-2">
          {ctx.currentProblem && (
            <div>
              <div className="text-[10px] text-[#566276] uppercase tracking-widest font-semibold mb-1">Current Problem</div>
              <p className="text-[12px] text-[#aab4c3]">{ctx.currentProblem}</p>
            </div>
          )}
          {ctx.nextTask && (
            <div>
              <div className="text-[10px] text-[#566276] uppercase tracking-widest font-semibold mb-1">Next Task</div>
              <p className="text-[13px] text-[#aab4c3]">{ctx.nextTask}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function CtxCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-[#0b0f18] border border-[rgba(255,255,255,0.06)] p-4 space-y-2.5">
      <div className="text-[10px] text-[#374153] uppercase tracking-widest font-semibold">{label}</div>
      {children}
    </div>
  )
}

function ProjectContextEditor({
  project,
  onSave,
  onCancel,
}: {
  project: { name: string; context: ProjectContext }
  onSave: (ctx: Partial<ProjectContext>) => void
  onCancel: () => void
}) {
  const ctx = project.context
  const [summary, setSummary] = useState(ctx.summary)
  const [stack, setStack] = useState(ctx.stack.join(', '))
  const [architecture, setArchitecture] = useState(ctx.architecture)
  const [rules, setRules] = useState(ctx.rules.join('\n'))
  const [currentState, setCurrentState] = useState(ctx.currentState)
  const [currentProblem, setCurrentProblem] = useState(ctx.currentProblem)
  const [nextTask, setNextTask] = useState(ctx.nextTask)
  const [notes, setNotes] = useState(ctx.notes)

  const inputCls = "w-full bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] rounded-lg px-3 py-2 text-[12px] text-[#dce3ee] placeholder-[#283140] focus:outline-none focus:border-[rgba(214,173,58,0.5)] transition-colors resize-none"

  const save = () => {
    onSave({
      summary,
      stack: stack.split(',').map(s => s.trim()).filter(Boolean),
      architecture,
      rules: rules.split('\n').map(r => r.trim()).filter(Boolean),
      currentState,
      currentProblem,
      nextTask,
      notes,
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#374153]">Edit Project Context</h3>
        <div className="flex gap-2">
          <button onClick={onCancel} className="px-3 py-1.5 rounded-lg text-[12px] text-[#566276] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Cancel</button>
          <button onClick={save} className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[#d6ad3a] text-white hover:bg-[#e3bf55] transition-colors">Save</button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 space-y-1.5">
          <label className="text-[10px] text-[#374153] uppercase tracking-widest">Summary</label>
          <textarea rows={2} value={summary} onChange={e => setSummary(e.target.value)} className={inputCls} placeholder="Brief project description…" />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] text-[#374153] uppercase tracking-widest">Stack (comma-separated)</label>
          <input value={stack} onChange={e => setStack(e.target.value)} className={inputCls} placeholder="FastAPI, PostgreSQL, Docker" />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] text-[#374153] uppercase tracking-widest">Current State</label>
          <input value={currentState} onChange={e => setCurrentState(e.target.value)} className={inputCls} placeholder="Current implementation status…" />
        </div>
        <div className="col-span-2 space-y-1.5">
          <label className="text-[10px] text-[#374153] uppercase tracking-widest">Architecture</label>
          <textarea rows={3} value={architecture} onChange={e => setArchitecture(e.target.value)} className={inputCls} placeholder="Describe the architecture…" />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] text-[#374153] uppercase tracking-widest">Important Rules (one per line)</label>
          <textarea rows={4} value={rules} onChange={e => setRules(e.target.value)} className={inputCls} placeholder="Always run migrations first&#10;Never touch PROD DB directly" />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] text-[#374153] uppercase tracking-widest">Current Problem</label>
          <textarea rows={2} value={currentProblem} onChange={e => setCurrentProblem(e.target.value)} className={inputCls} placeholder="Active issue or blocker…" />
          <label className="text-[10px] text-[#374153] uppercase tracking-widest mt-2 block">Next Task</label>
          <textarea rows={2} value={nextTask} onChange={e => setNextTask(e.target.value)} className={inputCls} placeholder="What to work on next…" />
        </div>
      </div>
    </div>
  )
}

// ── SSH Connections View ──────────────────────────────────────────────────────
// ── SSH Connections View ──────────────────────────────────────────────────────
export function SshConnectionsView({ onEdit, onNew }: { onEdit: (i: Item) => void; onNew: () => void }) {
  const { workspace, updateItem, toast } = useApp()
  const [busyId, setBusyId] = useState<string | null>(null)
  const credentials = workspace.items
    .filter(i => i.type === 'credential' && !i.archived && Boolean((i.content as import('../types').CredentialContent).sshEnabled))
    .sort((a, b) => {
      const ac = a.content as import('../types').CredentialContent
      const bc = b.content as import('../types').CredentialContent
      if (Boolean(ac.sshFavorite) !== Boolean(bc.sshFavorite)) return ac.sshFavorite ? -1 : 1
      return (bc.sshLastConnectedAt ?? '').localeCompare(ac.sshLastConnectedAt ?? '')
    })

  const projectName = (item: Item) => item.projectId ? (workspace.projects.find(p => p.id === item.projectId)?.name ?? 'Unknown project') : 'Global'

  const connect = async (item: Item) => {
    const c = item.content as import('../types').CredentialContent
    try {
      setBusyId(item.id)
      const { openSshTerminalNative } = await import('../storage')
      const keyPath = c.sshAuthMode === 'key' ? c.sshKeyPath : undefined
      await openSshTerminalNative({ host: c.host, username: c.username, port: c.sshPort || '22', keyPath })
      updateItem(item.id, { content: { ...c, sshLastConnectedAt: new Date().toISOString() } })
      toast(`Opening SSH · ${c.username}@${c.host}`)
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), 'error')
    } finally { setBusyId(null) }
  }

  const enableOneClick = async (item: Item) => {
    const c = item.content as import('../types').CredentialContent
    if (!c.password) {
      toast('Save the SSH password in this Credential first', 'error')
      return
    }
    try {
      setBusyId(item.id)
      const { setupSshOneClickNative } = await import('../storage')
      const result = await setupSshOneClickNative({
        profileId: item.id,
        host: c.host,
        username: c.username,
        port: c.sshPort || '22',
        password: c.password,
      })
      updateItem(item.id, { content: { ...c, sshKeyPath: result.privateKeyPath, sshAuthMode: 'key' } })
      toast('One-click SSH enabled')
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), 'error')
    } finally { setBusyId(null) }
  }

  const verifyKey = async (item: Item) => {
    const c = item.content as import('../types').CredentialContent
    if (!c.sshKeyPath) return
    try {
      setBusyId(item.id)
      const { testSshKeyNative } = await import('../storage')
      const ok = await testSshKeyNative({ host: c.host, username: c.username, port: c.sshPort || '22', keyPath: c.sshKeyPath })
      toast(ok ? 'SSH key login verified' : 'SSH key login failed', ok ? 'success' : 'error')
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), 'error')
    } finally { setBusyId(null) }
  }

  const toggleFavorite = (item: Item) => {
    const c = item.content as import('../types').CredentialContent
    updateItem(item.id, { content: { ...c, sshFavorite: !c.sshFavorite } })
  }

  const favorites = credentials.filter(i => Boolean((i.content as import('../types').CredentialContent).sshFavorite))
  const recent = credentials.filter(i => Boolean((i.content as import('../types').CredentialContent).sshLastConnectedAt)).slice(0, 5)

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5">
      <div className="flex items-end justify-between mb-5">
        <div>
          <div className="text-[9px] font-mono tracking-[0.18em] text-[#566276] uppercase mb-1">Remote access</div>
          <h2 className="text-[18px] font-semibold text-[#dce3ee]">SSH Connections</h2>
          <p className="text-[11px] text-[#566276] mt-1">Save a password once, enable one-click access, then Connect opens an authenticated terminal.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-[10px] font-mono text-[#566276] border border-[rgba(255,255,255,.07)] rounded-lg px-2.5 py-1.5">{credentials.length} HOST{credentials.length === 1 ? '' : 'S'}</div>
          <button onClick={onNew} className="px-3 py-1.5 rounded-lg text-[11px] font-medium text-[#dce3ee] border border-[rgba(214,173,58,.24)] bg-[rgba(214,173,58,.07)] hover:bg-[rgba(214,173,58,.12)] transition-colors">+ Add SSH</button>
        </div>
      </div>

      {(favorites.length > 0 || recent.length > 0) && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 mb-4">
          {favorites.length > 0 && <div className="rounded-xl border border-[rgba(255,255,255,.06)] bg-[#090d15] px-4 py-3"><div className="text-[9px] font-mono tracking-[.14em] text-[#566276] uppercase mb-2">Favorites</div><div className="flex flex-wrap gap-2">{favorites.map(i => <button key={i.id} onClick={() => void connect(i)} className="px-2.5 py-1.5 rounded-lg text-[10px] text-[#b8c4d4] bg-[rgba(255,255,255,.035)] hover:bg-[rgba(79,128,189,.1)] border border-[rgba(255,255,255,.05)]">★ {i.title}</button>)}</div></div>}
          {recent.length > 0 && <div className="rounded-xl border border-[rgba(255,255,255,.06)] bg-[#090d15] px-4 py-3"><div className="text-[9px] font-mono tracking-[.14em] text-[#566276] uppercase mb-2">Recent</div><div className="flex flex-wrap gap-2">{recent.map(i => { const c=i.content as import('../types').CredentialContent; return <button key={i.id} onClick={() => void connect(i)} className="px-2.5 py-1.5 rounded-lg text-[10px] text-[#8f9aab] bg-[rgba(255,255,255,.025)] hover:bg-[rgba(79,128,189,.08)] border border-[rgba(255,255,255,.05)]">{i.title} · {relativeTime(c.sshLastConnectedAt!)}</button> })}</div></div>}
        </div>
      )}

      {credentials.length === 0 ? (
        <div className="rounded-2xl border border-[rgba(255,255,255,.07)] bg-[#0b0f18] p-8 text-center">
          <div className="text-[#dce3ee] text-[14px] font-medium">No SSH connections yet</div>
          <div className="text-[#566276] text-[11px] mt-2 max-w-md mx-auto">Open a Credential and enable “Use this credential for SSH Connections”. Password authentication works immediately; One-click setup converts it to key authentication.</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {credentials.map(item => {
            const c = item.content as import('../types').CredentialContent
            const keyReady = c.sshAuthMode === 'key' && Boolean(c.sshKeyPath)
            return (
              <div key={item.id} className="group rounded-xl border border-[rgba(255,255,255,.07)] bg-[#0b0f18] hover:border-[rgba(79,128,189,.24)] transition-all duration-200 overflow-hidden">
                <div className="p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg border border-[rgba(79,128,189,.18)] bg-[rgba(79,128,189,.06)] flex items-center justify-center text-[#7797bd] font-mono text-[12px]">&gt;_</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="text-[13px] font-medium text-[#dce3ee] truncate">{item.title}</div>
                      {item.environment && <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-[rgba(255,255,255,.08)] text-[#718096]">{item.environment}</span>}
                      <button onClick={() => toggleFavorite(item)} className={`ml-auto text-[14px] ${c.sshFavorite ? 'text-[#d6ad3a]' : 'text-[#374153] hover:text-[#718096]'}`} title="Favorite">★</button>
                    </div>
                    <div className="font-mono text-[12px] text-[#8fb7e8] mt-1.5 truncate">{c.username}@{c.host}:{c.sshPort || '22'}</div>
                    <div className="flex items-center gap-2 mt-2 text-[9px] font-mono tracking-[.08em] uppercase">
                      <span className="text-[#566276]">{projectName(item)}</span><span className="text-[#2d3746]">/</span>
                      <span className={keyReady ? 'text-emerald-400' : 'text-amber-400'}>{keyReady ? 'ONE-CLICK READY' : 'PASSWORD LOGIN'}</span>
                      {c.sshLastConnectedAt && <><span className="text-[#2d3746]">/</span><span className="text-[#566276]">{relativeTime(c.sshLastConnectedAt)}</span></>}
                    </div>
                  </div>
                </div>
                <div className="border-t border-[rgba(255,255,255,.05)] px-3 py-2.5 flex items-center gap-2">
                  <button disabled={busyId === item.id} onClick={() => void connect(item)} className="px-3 py-1.5 rounded-lg text-[11px] font-medium text-[#dce3ee] border border-[rgba(79,128,189,.28)] bg-[rgba(79,128,189,.08)] hover:bg-[rgba(79,128,189,.14)] disabled:opacity-50 transition-colors">{busyId === item.id ? 'Working…' : 'Connect'}</button>
                  {!keyReady ? <button disabled={busyId === item.id} onClick={() => void enableOneClick(item)} className="px-3 py-1.5 rounded-lg text-[11px] font-medium text-emerald-300 border border-emerald-400/20 bg-emerald-400/5 hover:bg-emerald-400/10 disabled:opacity-50 transition-colors">Enable one-click SSH</button> : <button disabled={busyId === item.id} onClick={() => void verifyKey(item)} className="px-3 py-1.5 rounded-lg text-[11px] text-[#8f9aab] hover:text-[#dce3ee] hover:bg-[rgba(255,255,255,.05)]">Verify key</button>}
                  <button onClick={() => onEdit(item)} className="ml-auto px-2.5 py-1.5 rounded-lg text-[11px] text-[#566276] hover:text-[#8f9aab] hover:bg-[rgba(255,255,255,.05)] transition-colors">Edit</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
