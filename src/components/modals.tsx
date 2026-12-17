import { useState, useEffect, useRef } from 'react'
import type { Item, ItemType, Env, AITool, ProblemStatus, TaskItem, Project, Attachment, CanvasElement } from '../types'
import { useApp } from '../store'
import { EnvBadge, Tag } from './atoms'
import { IPlus, ITrash } from '../icons'
import { SmartNoteEditor } from './SmartNoteEditor'
import { AttachmentEditor, AttachmentList } from './Attachments'

// ── Shared modal shell ─────────────────────────────────────────────────────────
function ModalShell({ title, onClose, children, footer, expandable = false, expanded = false, onToggleExpand }: {
  title: string
  onClose: () => void
  children: React.ReactNode
  footer: React.ReactNode
  expandable?: boolean
  expanded?: boolean
  onToggleExpand?: () => void
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm">
      <div className={`${expanded ? 'w-[calc(100vw-48px)] h-[calc(100vh-48px)]' : 'w-[640px] max-h-[88vh]'} flex flex-col bg-[#0b0f18] border border-[rgba(255,255,255,0.1)] rounded-2xl shadow-2xl overflow-hidden transition-all`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.06)] shrink-0">
          <h2 className="text-[14px] font-semibold text-[#dce3ee]">{title}</h2>
          <div className="flex items-center gap-1">
            {expandable && <button type="button" onClick={onToggleExpand} className="px-2 py-1 rounded-md text-[10px] text-[#6f7b8e] hover:text-[#c8d5d1] hover:bg-[rgba(255,255,255,0.06)]">{expanded ? 'Restore' : 'Expand'}</button>}
            <button onClick={onClose} className="w-6 h-6 rounded-md flex items-center justify-center text-[#566276] hover:text-[#8f9aab] hover:bg-[rgba(255,255,255,0.06)] text-[11px] transition-colors">✕</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">{children}</div>
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[rgba(255,255,255,0.06)] bg-[rgba(0,0,0,0.2)] shrink-0">{footer}</div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] text-[#374153] uppercase tracking-widest font-medium">{label}</label>
      {children}
    </div>
  )
}

const inputCls = "w-full bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] rounded-lg px-3 py-2 text-[13px] text-[#dce3ee] placeholder-[#283140] focus:outline-none focus:border-[rgba(214,173,58,0.5)] transition-colors"
const monoCls = "w-full bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.08)] rounded-lg px-3 py-2 text-[12px] font-mono text-[#8fb7e8] placeholder-[#283140] focus:outline-none focus:border-[rgba(214,173,58,0.4)] transition-colors resize-y min-h-[96px]"
const textareaCls = `${inputCls} resize-y min-h-[96px]`

function EnvSelector({ value, onChange }: { value: Env; onChange: (v: Env) => void }) {
  const envs: Array<{ label: string; value: Env }> = [
    { label: 'None', value: null },
    { label: 'DEV', value: 'DEV' },
    { label: 'STAGE', value: 'STAGE' },
    { label: 'PROD', value: 'PROD' },
  ]
  return (
    <div className="flex gap-1">
      {envs.map(e => (
        <button
          key={String(e.value)}
          onClick={() => onChange(e.value)}
          className={`flex-1 py-1.5 rounded-md text-[10px] font-mono font-medium border transition-colors ${value === e.value ? 'text-[#dce3ee] bg-[rgba(214,173,58,0.15)] border-[rgba(214,173,58,0.4)]' : 'text-[#374153] border-[rgba(255,255,255,0.06)] hover:text-[#566276]'}`}
        >
          {e.label}
        </button>
      ))}
    </div>
  )
}

function TagInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [input, setInput] = useState('')
  const add = () => {
    const tag = input.trim().replace(/^#/, '')
    if (tag && !value.includes(tag)) { onChange([...value, tag]); setInput('') }
  }
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-1.5">
        {value.map(t => (
          <span key={t} className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono text-[#566276] bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)]">
            #{t}
            <button onClick={() => onChange(value.filter(x => x !== t))} className="text-[#374153] hover:text-red-400 transition-colors">✕</button>
          </span>
        ))}
      </div>
      <input
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() } }}
        placeholder="#docker #api"
        className={`${inputCls} text-[12px] font-mono`}
      />
    </div>
  )
}

// ── Item Modal (Create + Edit) ─────────────────────────────────────────────────
interface ItemModalProps {
  projectId: string | null
  initialItem?: Item
  initialType?: ItemType
  onClose: () => void
}

function useItemForm(item?: Item, defaultType?: ItemType, projectId: string | null = null) {
  const [type, setType] = useState<ItemType>(item?.type === 'canvas' ? 'note' : (item?.type ?? defaultType ?? 'note'))
  const [title, setTitle] = useState(item?.title ?? '')
  const [env, setEnv] = useState<Env>(item?.environment ?? null)
  const [tags, setTags] = useState<string[]>(item?.tags ?? [])
  const [pinned, setPinned] = useState(item?.pinned ?? false)
  // type-specific
  const [noteText, setNoteText] = useState(item?.type === 'note' ? (item.content as { text: string }).text : '')
  const [cmdCommand, setCmdCommand] = useState(item?.type === 'command' ? (item.content as { command: string }).command : '')
  const [cmdDesc, setCmdDesc] = useState(item?.type === 'command' ? ((item.content as { description?: string }).description ?? '') : '')
  const [credHost, setCredHost] = useState(item?.type === 'credential' ? (item.content as { host: string }).host : '')
  const [credPort, setCredPort] = useState(item?.type === 'credential' ? (item.content as { port: string }).port : '5432')
  const [credUser, setCredUser] = useState(item?.type === 'credential' ? (item.content as { username: string }).username : '')
  const [credPass, setCredPass] = useState(item?.type === 'credential' ? (item.content as { password: string }).password : '')
  const [credDb, setCredDb] = useState(item?.type === 'credential' ? ((item.content as { database?: string }).database ?? '') : '')
  const [credNotes, setCredNotes] = useState(item?.type === 'credential' ? ((item.content as { notes?: string }).notes ?? '') : '')
  const [credSshEnabled, setCredSshEnabled] = useState(item?.type === 'credential' ? ((item.content as { sshEnabled?: boolean }).sshEnabled ?? false) : false)
  const [credSshPort, setCredSshPort] = useState(item?.type === 'credential' ? ((item.content as { sshPort?: string }).sshPort ?? '22') : '22')
  const [credSshKeyPath, setCredSshKeyPath] = useState(item?.type === 'credential' ? ((item.content as { sshKeyPath?: string }).sshKeyPath ?? '') : '')
  const [credSshAuthMode, setCredSshAuthMode] = useState<'password' | 'key'>(item?.type === 'credential' ? ((item.content as { sshAuthMode?: 'password' | 'key' }).sshAuthMode ?? (((item.content as { sshKeyPath?: string }).sshKeyPath) ? 'key' : 'password')) : 'password')
  const [promptText, setPromptText] = useState(item?.type === 'prompt' ? (item.content as { text: string }).text : '')
  const [aiTool, setAiTool] = useState<AITool | ''>((item?.type === 'prompt' ? (item.content as { aiTool?: AITool }).aiTool : undefined) ?? '')
  const [probStatus, setProbStatus] = useState<ProblemStatus>((item?.type === 'problem' ? (item.content as { status: ProblemStatus }).status : undefined) ?? 'open')
  const [probProblem, setProbProblem] = useState(item?.type === 'problem' ? (item.content as { problem: string }).problem : '')
  const [probTried, setProbTried] = useState(item?.type === 'problem' ? ((item.content as { tried?: string }).tried ?? '') : '')
  const [probSolution, setProbSolution] = useState(item?.type === 'problem' ? ((item.content as { solution?: string }).solution ?? '') : '')
  const [probCmd, setProbCmd] = useState(item?.type === 'problem' ? ((item.content as { relatedCommand?: string }).relatedCommand ?? '') : '')
  const [taskDesc, setTaskDesc] = useState(item?.type === 'task' ? ((item.content as { description?: string }).description ?? '') : '')
  const [taskItems, setTaskItems] = useState<TaskItem[]>(item?.type === 'task' ? (item.content as { items: TaskItem[] }).items : [{ id: Math.random().toString(36).slice(2), label: '', done: false }])
  const [linkUrl, setLinkUrl] = useState(item?.type === 'link' ? (item.content as { url: string }).url : 'https://')
  const [linkDesc, setLinkDesc] = useState(item?.type === 'link' ? ((item.content as { description?: string }).description ?? '') : '')
  const [canvasElements, setCanvasElements] = useState<CanvasElement[]>(item?.type === 'canvas' ? ((item.content as { elements?: CanvasElement[] }).elements ?? []) : (item?.type === 'note' ? ((item.content as { elements?: CanvasElement[] }).elements ?? []) : []))

  const buildContent = () => {
    switch (type) {
      case 'note': return { text: noteText, elements: canvasElements }
      case 'command': return { command: cmdCommand, description: cmdDesc }
      case 'credential': return { host: credHost, port: credPort, username: credUser, password: credPass, database: credDb, notes: credNotes, sshEnabled: credSshEnabled, sshPort: credSshPort, sshKeyPath: credSshKeyPath, sshAuthMode: credSshAuthMode, sshFavorite: item?.type === 'credential' ? ((item.content as { sshFavorite?: boolean }).sshFavorite ?? false) : false, sshLastConnectedAt: item?.type === 'credential' ? (item.content as { sshLastConnectedAt?: string }).sshLastConnectedAt : undefined }
      case 'prompt': return { text: promptText, aiTool: aiTool || undefined }
      case 'problem': return { status: probStatus, problem: probProblem, tried: probTried, solution: probSolution, relatedCommand: probCmd }
      case 'task': return { description: taskDesc, items: taskItems.filter(i => i.label.trim()) }
      case 'link': return { url: linkUrl, description: linkDesc }
      case 'canvas': return { elements: canvasElements }
    }
  }

  return {
    type, setType, title, setTitle, env, setEnv, tags, setTags, pinned, setPinned,
    noteText, setNoteText,
    cmdCommand, setCmdCommand, cmdDesc, setCmdDesc,
    credHost, setCredHost, credPort, setCredPort, credUser, setCredUser, credPass, setCredPass, credDb, setCredDb, credNotes, setCredNotes, credSshEnabled, setCredSshEnabled, credSshPort, setCredSshPort, credSshKeyPath, setCredSshKeyPath, credSshAuthMode, setCredSshAuthMode,
    promptText, setPromptText, aiTool, setAiTool,
    probStatus, setProbStatus, probProblem, setProbProblem, probTried, setProbTried, probSolution, setProbSolution, probCmd, setProbCmd,
    taskDesc, setTaskDesc, taskItems, setTaskItems,
    linkUrl, setLinkUrl, linkDesc, setLinkDesc,
    canvasElements, setCanvasElements,
    buildContent,
  }
}

export function ItemModal({ projectId, initialItem, initialType, onClose }: ItemModalProps) {
  const { createItem, updateItem, toast, workspace } = useApp()
  const form = useItemForm(initialItem, initialType, projectId)
  const isEdit = !!initialItem
  const [showCredentialPassword, setShowCredentialPassword] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const draftKeyRef = useRef(initialItem?.id ?? `draft-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
  const [attachments, setAttachments] = useState<Attachment[]>(initialItem?.attachments ?? [])
  const [quickGroup, setQuickGroup] = useState(initialItem?.quickGroup ?? 'General')
  const initialSnapshot = useRef('')
  const projectItems = workspace.items.filter(i => i.projectId === projectId && !i.archived && i.id !== initialItem?.id)

  const snapshot = () => JSON.stringify({ type:form.type,title:form.title,env:form.env,tags:form.tags,pinned:form.pinned,quickGroup,content:form.buildContent(),attachments })
  if (!initialSnapshot.current) initialSnapshot.current = snapshot()
  const dirty = snapshot() !== initialSnapshot.current
  const guardedClose = () => dirty ? setConfirmDiscard(true) : onClose()

  useEffect(() => {
    if (form.type !== 'note') return
    const key = `stacknote_note_draft_${initialItem?.id ?? projectId ?? 'global'}`
    const timer = window.setTimeout(() => {
      localStorage.setItem(key, JSON.stringify({ title: form.title, text: form.noteText, elements: form.canvasElements, savedAt: new Date().toISOString() }))
    }, 400)
    return () => window.clearTimeout(timer)
  }, [form.type, form.title, form.noteText, form.canvasElements, initialItem?.id, projectId])

  useEffect(() => {
    if (form.type !== 'note') return
    const key = `stacknote_note_draft_${initialItem?.id ?? projectId ?? 'global'}`
    try {
      const raw = localStorage.getItem(key)
      if (!raw) return
      const draft = JSON.parse(raw) as { title?: string; text?: string; elements?: CanvasElement[]; savedAt?: string }
      const newerThanItem = !initialItem || !draft.savedAt || draft.savedAt > initialItem.updatedAt
      if (newerThanItem && typeof draft.text === 'string' && draft.text !== form.noteText) {
        form.setNoteText(draft.text)
        if (draft.title && !form.title) form.setTitle(draft.title)
        if (Array.isArray(draft.elements)) form.setCanvasElements(draft.elements)
        toast('Unsaved note draft recovered', 'info')
      }
    } catch {}
    // only recover once when the editor opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const save = () => {
    if (!form.title.trim()) return
    const data = { projectId, type: form.type, title: form.title.trim(), environment: form.env, tags: form.tags, pinned: form.pinned, archived: false, quickGroup: form.pinned ? (quickGroup.trim() || 'General') : undefined, attachments, content: form.buildContent() }
    if (isEdit) { updateItem(initialItem.id, data); toast('Saved') }
    else { createItem(data); toast(`${form.type.charAt(0).toUpperCase() + form.type.slice(1)} saved`) }
    if (form.type === 'note') localStorage.removeItem(`stacknote_note_draft_${initialItem?.id ?? projectId ?? 'global'}`)
    initialSnapshot.current = snapshot()
    setConfirmDiscard(false)
    onClose()
  }

  const insertReference = (title: string) => form.setNoteText(`${form.noteText}${form.noteText && !form.noteText.endsWith(' ') ? ' ' : ''}[[${title}]]`)
  const TYPES: ItemType[] = ['note', 'command', 'credential', 'prompt', 'problem', 'task', 'link']
  const typeLabel = (t: ItemType) => t.charAt(0).toUpperCase() + t.slice(1)

  return (
    <>
    <ModalShell
      title={isEdit ? `Edit ${typeLabel(form.type)}` : `Add to ${projectId ? '' : 'Global Snippets'}`}
      onClose={guardedClose}
      expandable
      expanded={expanded}
      onToggleExpand={() => setExpanded(v => !v)}
      footer={
        <>
          <button onClick={guardedClose} className="px-4 py-2 rounded-lg text-[13px] text-[#566276] hover:text-[#8f9aab] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Cancel</button>
          <button onClick={save} className="px-4 py-2 rounded-lg text-[13px] font-medium bg-[#d6ad3a] text-white hover:bg-[#e3bf55] transition-colors shadow-[0_0_12px_rgba(214,173,58,0.3)]">
            {isEdit ? 'Save changes' : 'Save'}
          </button>
        </>
      }
    >
      {/* Type selector */}
      {!isEdit && (
        <Field label="Type">
          <div className="flex flex-wrap gap-1">
            {TYPES.map(t => (
              <button
                key={t}
                onClick={() => form.setType(t)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${form.type === t ? 'bg-[rgba(214,173,58,0.15)] border-[rgba(214,173,58,0.4)] text-[#dce3ee]' : 'border-[rgba(255,255,255,0.06)] text-[#374153] hover:text-[#6f7b8e]'}`}
              >
                {typeLabel(t)}
              </button>
            ))}
          </div>
        </Field>
      )}

      {/* Title */}
      <Field label="Title">
        <input autoFocus value={form.title} onChange={e => form.setTitle(e.target.value)} placeholder="Enter a title…" className={inputCls} />
      </Field>

      {/* Type-specific fields */}
      {form.type === 'note' && (
        <>
          <Field label="Content + drawing">
            <SmartNoteEditor
              text={form.noteText}
              onTextChange={form.setNoteText}
              elements={form.canvasElements}
              onElementsChange={form.setCanvasElements}
              expanded={expanded}
              placeholder="Write your note normally here. Use [[linked items]] when needed…"
            />
          </Field>
          <Field label="Link item">
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">{projectItems.slice(0,30).map(i => <button type="button" key={i.id} onClick={() => insertReference(i.title)} className="px-2 py-1 rounded-md text-[10px] text-[#8fb7e8] border border-[rgba(214,173,58,.2)] hover:bg-[rgba(214,173,58,.1)]">[[{i.title}]]</button>)}</div>
          </Field>
        </>
      )}

      {form.type === 'command' && (
        <>
          <Field label="Command">
            <textarea rows={3} value={form.cmdCommand} onChange={e => form.setCmdCommand(e.target.value)} placeholder="docker compose restart api" className={monoCls} />
          </Field>
          <Field label="Description (optional)">
            <input value={form.cmdDesc} onChange={e => form.setCmdDesc(e.target.value)} placeholder="What does this command do?" className={inputCls} />
          </Field>
        </>
      )}

      {form.type === 'credential' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Host"><input value={form.credHost} onChange={e => form.setCredHost(e.target.value)} placeholder="10.10.1.77" className={inputCls} /></Field>
            <Field label="Port"><input value={form.credPort} onChange={e => form.setCredPort(e.target.value)} placeholder="5432" className={inputCls} /></Field>
            <Field label="Username"><input value={form.credUser} onChange={e => form.setCredUser(e.target.value)} placeholder="postgres" className={inputCls} /></Field>
            <Field label="Password">
              <div className="relative">
                <input
                  type={showCredentialPassword ? 'text' : 'password'}
                  value={form.credPass}
                  onChange={e => form.setCredPass(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputCls} pr-16 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setShowCredentialPassword(v => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 rounded-md text-[10px] font-medium text-[#6f7b8e] hover:text-[#c8d5d1] hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                >
                  {showCredentialPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </Field>
            <Field label="Database (optional)"><input value={form.credDb} onChange={e => form.setCredDb(e.target.value)} placeholder="mydb" className={inputCls} /></Field>
          </div>
          <Field label="Notes (optional)">
            <textarea rows={2} value={form.credNotes} onChange={e => form.setCredNotes(e.target.value)} placeholder="Additional context…" className={textareaCls} />
          </Field>
          <div className="mt-2 rounded-xl border border-[rgba(255,255,255,0.07)] bg-[rgba(255,255,255,0.025)] p-3">
            <label className="flex items-center gap-2 text-[12px] text-[#aab4c3] cursor-pointer">
              <input type="checkbox" checked={form.credSshEnabled} onChange={e => form.setCredSshEnabled(e.target.checked)} />
              Use this credential for SSH Connections
            </label>
            {form.credSshEnabled && (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="SSH port"><input value={form.credSshPort} onChange={e => form.setCredSshPort(e.target.value)} placeholder="22" className={inputCls} /></Field>
                  <div>
                    <div className="text-[10px] text-[#566276] uppercase tracking-wider mb-1.5">Authentication</div>
                    <div className="flex rounded-lg border border-[rgba(255,255,255,.08)] overflow-hidden">
                      <button type="button" onClick={() => form.setCredSshAuthMode('password')} className={`flex-1 px-3 py-2 text-[11px] transition-colors ${form.credSshAuthMode === 'password' ? 'bg-[rgba(79,128,189,.14)] text-[#dce3ee]' : 'text-[#566276] hover:text-[#8f9aab]'}`}>Password</button>
                      <button type="button" onClick={() => form.setCredSshAuthMode('key')} className={`flex-1 px-3 py-2 text-[11px] transition-colors ${form.credSshAuthMode === 'key' ? 'bg-[rgba(79,128,189,.14)] text-[#dce3ee]' : 'text-[#566276] hover:text-[#8f9aab]'}`}>SSH Key</button>
                    </div>
                  </div>
                </div>
                {form.credSshAuthMode === 'key' && <Field label="Private key path"><input value={form.credSshKeyPath} onChange={e => form.setCredSshKeyPath(e.target.value)} placeholder="Generated automatically by One-click setup" className={inputCls} /></Field>}
                <div className="text-[10px] leading-relaxed text-[#566276]">Password mode opens SSH and asks for the password. From SSH Connections you can press <b className="text-[#8f9aab]">Enable one-click SSH</b>: Stacknote uses the saved password once to install its generated public key, then future connections use the key automatically.</div>
              </div>
            )}
          </div>
        </>
      )}

      {form.type === 'prompt' && (
        <>
          <Field label="Prompt content">
            <textarea rows={5} value={form.promptText} onChange={e => form.setPromptText(e.target.value)} placeholder="Enter your prompt…" className={textareaCls} />
          </Field>
          <Field label="AI tool (optional)">
            <div className="flex gap-1 flex-wrap">
              {(['ChatGPT', 'Claude', 'Codex', 'Gemini', 'Generic'] as AITool[]).map(t => (
                <button key={t} onClick={() => form.setAiTool(form.aiTool === t ? '' : t)} className={`px-2.5 py-1 rounded-md text-[11px] border transition-colors ${form.aiTool === t ? 'bg-[rgba(214,173,58,0.15)] border-[rgba(214,173,58,0.4)] text-[#dce3ee]' : 'border-[rgba(255,255,255,0.06)] text-[#374153] hover:text-[#6f7b8e]'}`}>{t}</button>
              ))}
            </div>
          </Field>
        </>
      )}

      {form.type === 'problem' && (
        <>
          <Field label="Status">
            <div className="flex gap-1">
              {(['open', 'investigating', 'solved'] as ProblemStatus[]).map(s => (
                <button key={s} onClick={() => form.setProbStatus(s)} className={`flex-1 py-1.5 rounded-md text-[11px] font-medium border transition-colors capitalize ${form.probStatus === s ? 'bg-[rgba(214,173,58,0.15)] border-[rgba(214,173,58,0.4)] text-[#dce3ee]' : 'border-[rgba(255,255,255,0.06)] text-[#374153] hover:text-[#6f7b8e]'}`}>{s}</button>
              ))}
            </div>
          </Field>
          <Field label="Problem description">
            <textarea rows={3} value={form.probProblem} onChange={e => form.setProbProblem(e.target.value)} placeholder="What went wrong?" className={textareaCls} />
          </Field>
          <Field label="What I tried (optional)">
            <textarea rows={2} value={form.probTried} onChange={e => form.setProbTried(e.target.value)} placeholder="What I attempted…" className={textareaCls} />
          </Field>
          <Field label="Solution (optional)">
            <textarea rows={3} value={form.probSolution} onChange={e => form.setProbSolution(e.target.value)} placeholder="How it was fixed…" className={textareaCls} />
          </Field>
          <Field label="Related command (optional)">
            <input value={form.probCmd} onChange={e => form.setProbCmd(e.target.value)} placeholder="alembic upgrade head" className={`${inputCls} font-mono text-[12px]`} />
          </Field>
        </>
      )}

      {form.type === 'task' && (
        <>
          <Field label="Description (optional)">
            <input value={form.taskDesc} onChange={e => form.setTaskDesc(e.target.value)} placeholder="Stage description…" className={inputCls} />
          </Field>
          <Field label="Checklist">
            <div className="space-y-1.5">
              {form.taskItems.map((t, i) => (
                <div key={t.id} className="flex items-center gap-2">
                  <input
                    value={t.label}
                    onChange={e => form.setTaskItems(items => items.map((x, j) => j === i ? { ...x, label: e.target.value } : x))}
                    placeholder={`Item ${i + 1}`}
                    className={`${inputCls} flex-1`}
                  />
                  <button onClick={() => form.setTaskItems(items => items.filter((_, j) => j !== i))} className="text-[#374153] hover:text-red-400 transition-colors shrink-0"><ITrash /></button>
                </div>
              ))}
              <button
                onClick={() => form.setTaskItems(items => [...items, { id: Math.random().toString(36).slice(2), label: '', done: false }])}
                className="flex items-center gap-1.5 text-[11px] text-[#374153] hover:text-[#566276] transition-colors"
              >
                <IPlus /> Add item
              </button>
            </div>
          </Field>
        </>
      )}

      {form.type === 'link' && (
        <>
          <Field label="URL">
            <input value={form.linkUrl} onChange={e => form.setLinkUrl(e.target.value)} placeholder="https://…" className={inputCls} />
          </Field>
          <Field label="Description (optional)">
            <input value={form.linkDesc} onChange={e => form.setLinkDesc(e.target.value)} placeholder="What is this link?" className={inputCls} />
          </Field>
        </>
      )}


      {form.type !== 'credential' && (
        <AttachmentEditor itemKey={draftKeyRef.current} value={attachments} onChange={setAttachments} />
      )}

      {/* Environment */}
      {form.type !== 'note' && form.type !== 'prompt' && (
        <Field label="Environment">
          <EnvSelector value={form.env} onChange={form.setEnv} />
        </Field>
      )}

      {/* Tags */}
      <Field label="Tags">
        <TagInput value={form.tags} onChange={form.setTags} />
      </Field>

      {/* Pin */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => form.setPinned(p => !p)}
          className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${form.pinned ? 'bg-[#d6ad3a]' : 'bg-[rgba(255,255,255,0.1)]'}`}
        >
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow ${form.pinned ? 'left-[18px]' : 'left-0.5'}`} />
        </button>
        <span className="text-[12px] text-[#6f7b8e]">Pin to Quick Access</span>
      </div>
      {form.pinned && <Field label="Quick Access group"><input value={quickGroup} onChange={e=>setQuickGroup(e.target.value)} placeholder="General / PROD / Database…" className={inputCls}/></Field>}
    </ModalShell>
    {confirmDiscard && <ConfirmModal title="Discard unsaved changes?" body="Your draft has not been saved yet. Keep editing or discard these changes." confirmLabel="Discard" onConfirm={onClose} onClose={() => setConfirmDiscard(false)} />}
  </>
  )
}

// ── Project Modal ──────────────────────────────────────────────────────────────
const PROJECT_COLORS = ['#d6ad3a', '#22c55e', '#f59e0b', '#ec4899', '#06b6d4', '#f97316', '#8b5cf6', '#e11d48']

interface ProjectModalProps {
  initialProject?: Project
  onClose: () => void
  onCreated?: (id: string) => void
}

export function ProjectModal({ initialProject, onClose, onCreated }: ProjectModalProps) {
  const { createProject, updateProject } = useApp()
  const [name, setName] = useState(initialProject?.name ?? '')
  const [description, setDescription] = useState(initialProject?.description ?? '')
  const [stack, setStack] = useState(initialProject?.stack.join(', ') ?? '')
  const [color, setColor] = useState(initialProject?.color ?? PROJECT_COLORS[0])
  const [defaultEnv, setDefaultEnv] = useState<Env>(initialProject?.defaultEnvironment ?? 'DEV')
  const isEdit = !!initialProject

  const save = () => {
    if (!name.trim()) return
    const stackArr = stack.split(',').map(s => s.trim()).filter(Boolean)
    if (isEdit) {
      updateProject(initialProject.id, { name: name.trim(), description, stack: stackArr, color, defaultEnvironment: defaultEnv })
      onClose()
    } else {
      const proj = createProject({ name: name.trim(), description, stack: stackArr, color, defaultEnvironment: defaultEnv })
      onCreated?.(proj.id)
      onClose()
    }
  }

  return (
    <ModalShell
      title={isEdit ? 'Edit project' : 'New project'}
      onClose={onClose}
      footer={
        <>
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-[13px] text-[#566276] hover:text-[#8f9aab] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Cancel</button>
          <button onClick={save} className="px-4 py-2 rounded-lg text-[13px] font-medium bg-[#d6ad3a] text-white hover:bg-[#e3bf55] transition-colors">
            {isEdit ? 'Save' : 'Create project'}
          </button>
        </>
      }
    >
      <Field label="Project name">
        <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="My Project" className={inputCls} />
      </Field>
      <Field label="Description">
        <input value={description} onChange={e => setDescription(e.target.value)} placeholder="What is this project?" className={inputCls} />
      </Field>
      <Field label="Technology stack">
        <input value={stack} onChange={e => setStack(e.target.value)} placeholder="FastAPI, PostgreSQL, Docker" className={inputCls} />
      </Field>
      <Field label="Color">
        <div className="flex gap-2">
          {PROJECT_COLORS.map(c => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-7 h-7 rounded-full transition-all ${color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0b0f18] scale-110' : 'opacity-60 hover:opacity-100'}`}
              style={{ background: c }}
            />
          ))}
        </div>
      </Field>
      <Field label="Default environment">
        <EnvSelector value={defaultEnv} onChange={setDefaultEnv} />
      </Field>
    </ModalShell>
  )
}

// ── Confirm Modal ──────────────────────────────────────────────────────────────
export function ConfirmModal({ title, body, confirmLabel = 'Confirm', danger = true, onConfirm, onClose }: {
  title: string
  body: string
  confirmLabel?: string
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="w-[400px] bg-[#0b0f18] border border-[rgba(255,255,255,0.1)] rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-5">
          <h2 className="text-[15px] font-semibold text-[#dce3ee] mb-2">{title}</h2>
          <p className="text-[13px] text-[#6f7b8e] leading-relaxed">{body}</p>
        </div>
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-[rgba(255,255,255,0.06)] bg-[rgba(0,0,0,0.2)]">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-[13px] text-[#566276] hover:text-[#8f9aab] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Cancel</button>
          <button
            onClick={() => { onConfirm(); onClose() }}
            className={`px-4 py-2 rounded-lg text-[13px] font-medium transition-colors ${danger ? 'bg-red-500/80 text-white hover:bg-red-500' : 'bg-[#d6ad3a] text-white hover:bg-[#e3bf55]'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Move to project modal ──────────────────────────────────────────────────────
export function MoveModal({ item, onClose }: { item: Item; onClose: () => void }) {
  const { workspace, moveItem } = useApp()
  const others = workspace.projects.filter(p => p.id !== item.projectId)

  return (
    <ModalShell
      title="Move to project"
      onClose={onClose}
      footer={<button onClick={onClose} className="px-4 py-2 rounded-lg text-[13px] text-[#566276] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Cancel</button>}
    >
      {item.projectId !== null && (
        <button
          onClick={() => { moveItem(item.id, null); onClose() }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.12)] hover:bg-[rgba(255,255,255,0.04)] transition-colors text-left"
        >
          <span className="w-2 h-2 rounded-full bg-[#566276] shrink-0" />
          <span className="text-[13px] text-[#aab4c3]">Global Snippets</span>
        </button>
      )}
      {others.map(p => (
        <button
          key={p.id}
          onClick={() => { moveItem(item.id, p.id); onClose() }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.12)] hover:bg-[rgba(255,255,255,0.04)] transition-colors text-left"
        >
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
          <div>
            <div className="text-[13px] font-medium text-[#dce3ee]">{p.name}</div>
            <div className="text-[11px] text-[#374153] font-mono">{p.stack.slice(0, 3).join(' · ')}</div>
          </div>
        </button>
      ))}
    </ModalShell>
  )
}

// ── Item Detail Modal ──────────────────────────────────────────────────────────
export function DetailModal({ item, onClose, onEdit, onOpenItem }: { item: Item; onClose: () => void; onEdit: (i: Item) => void; onOpenItem?: (i: Item) => void }) {
  const { archiveItem, deleteItem, pinItem, duplicateItem, updateItem, restoreItemVersion, toast, workspace } = useApp()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [credentialRevealed, setCredentialRevealed] = useState(false)
  const [showHistory, setShowHistory] = useState(false)

  useEffect(() => {
    setCredentialRevealed(false)
  }, [item.id])

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const renderContent = () => {
    switch (item.type) {
      case 'command': {
        const c = item.content as { command: string; description?: string }
        return (
          <div className="space-y-3">
            <pre className="font-mono text-[13px] text-[#8fb7e8] bg-[rgba(0,0,0,0.4)] rounded-xl px-4 py-3 overflow-x-auto border border-[rgba(214,173,58,0.15)]"><code>{c.command}</code></pre>
            {c.description && <p className="text-[13px] text-[#8f9aab]">{c.description}</p>}
          </div>
        )
      }
      case 'credential': {
        const c = item.content as { host: string; port: string; username: string; password: string; database?: string; notes?: string }
        const copy = (value: string, label: string) => {
          navigator.clipboard.writeText(value).then(() => toast(`${label} copied`)).catch(() => toast('Could not copy'))
        }
        const fields = [
          { label: 'Host', value: c.host },
          { label: 'Port', value: c.port },
          { label: 'Database', value: c.database ?? '—', copyValue: c.database ?? '' },
          { label: 'Username', value: c.username },
        ]
        return (
          <div className="space-y-1">
            {fields.map(field => (
              <div key={field.label} className="group flex items-center gap-3 py-2.5 border-b border-[rgba(255,255,255,0.04)]">
                <span className="text-[11px] text-[#566276] font-mono w-24 shrink-0">{field.label}</span>
                <span className="text-[13px] font-mono text-[#adb8c8] flex-1 min-w-0 break-all">{field.value}</span>
                {(field.copyValue ?? field.value) && (field.copyValue ?? field.value) !== '—' && (
                  <button
                    type="button"
                    onClick={() => copy(field.copyValue ?? field.value, field.label)}
                    className="opacity-0 group-hover:opacity-100 px-2 py-1 rounded-md text-[10px] font-medium text-[#617b73] hover:text-[#c8d5d1] hover:bg-[rgba(255,255,255,0.06)] transition-all"
                  >
                    Copy
                  </button>
                )}
              </div>
            ))}

            <div className="flex items-center gap-3 py-2.5 border-b border-[rgba(255,255,255,0.04)]">
              <span className="text-[11px] text-[#566276] font-mono w-24 shrink-0">Password</span>
              <span className={`text-[13px] font-mono flex-1 min-w-0 break-all ${credentialRevealed ? 'text-[#dce3ee]' : 'text-[#8f9aab] tracking-[0.12em]'}`}>
                {credentialRevealed ? c.password : '••••••••••••'}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setCredentialRevealed(v => !v)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors ${credentialRevealed ? 'text-[#9cc1ee] bg-[rgba(214,173,58,0.10)] hover:bg-[rgba(214,173,58,0.16)]' : 'text-[#748196] hover:text-[#c8d5d1] hover:bg-[rgba(255,255,255,0.06)]'}`}
                >
                  {credentialRevealed ? 'Hide' : 'Show'}
                </button>
                <button
                  type="button"
                  onClick={() => copy(c.password, 'Password')}
                  className="px-2.5 py-1.5 rounded-md text-[11px] font-medium text-[#748196] hover:text-[#c8d5d1] hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                >
                  Copy
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  const db = c.database ? `/${c.database}` : ''
                  copy(`Host: ${c.host}\nPort: ${c.port}\nDatabase: ${c.database ?? ''}\nUsername: ${c.username}\nPassword: ${c.password}\nConnection: postgresql://${c.username}:${c.password}@${c.host}:${c.port}${db}`, 'Credentials')
                }}
                className="px-3 py-1.5 rounded-lg text-[11px] font-medium text-[#8fb7e8] bg-[rgba(214,173,58,0.10)] hover:bg-[rgba(214,173,58,0.16)] border border-[rgba(214,173,58,0.16)] transition-colors"
              >
                Copy all credentials
              </button>
            </div>
            {c.notes && <p className="text-[12px] text-[#6f7b8e] mt-3 pt-3 border-t border-[rgba(255,255,255,0.04)] whitespace-pre-wrap">{c.notes}</p>}
          </div>
        )
      }
      case 'note': {
        const c = item.content as { text: string; elements?: CanvasElement[] }
        const renderLine = (line:string, idx:number) => {
          const parts=line.split(/(\[\[[^\]]+\]\])/g)
          return <p key={idx} className="text-[#aab4c3] leading-relaxed">{parts.map((part,j)=>{const m=part.match(/^\[\[([^\]]+)\]\]$/); if(!m)return <span key={j}>{part}</span>; const target=workspace.items.find(x=>x.projectId===item.projectId&&x.title.toLowerCase()===m[1].toLowerCase()&&!x.archived); return target?<button key={j} onClick={()=>onOpenItem?.(target)} className="text-[#8fb7e8] hover:underline">[[{m[1]}]]</button>:<span key={j} className="text-[#d6ad3a]">[[{m[1]}]]</span>}) || <br/>}</p>
        }
        if (c.elements?.length) return <SmartNoteEditor text={c.text} elements={c.elements} readOnly />
        return <div className="prose prose-invert text-[13px]">{c.text.split('\n').map(renderLine)}</div>
      }
      case 'canvas': {
        const c = item.content as { elements?: CanvasElement[] }
        return <SmartNoteEditor text="" elements={c.elements ?? []} readOnly />
      }
      case 'prompt': {
        const c = item.content as { text: string; aiTool?: string }
        return (
          <div className="space-y-2">
            {c.aiTool && <span className="text-[10px] font-medium px-2 py-0.5 rounded border border-[rgba(214,173,58,0.3)] text-[#8fb7e8]">{c.aiTool}</span>}
            <p className="text-[13px] text-[#aab4c3] leading-relaxed whitespace-pre-wrap">{c.text}</p>
          </div>
        )
      }
      case 'problem': {
        const c = item.content as { status: string; problem: string; tried?: string; solution?: string; relatedCommand?: string }
        return (
          <div className="space-y-4">
            <div><div className="text-[10px] text-[#374153] uppercase tracking-widest mb-1">Problem</div><p className="text-[13px] text-[#aab4c3] leading-relaxed">{c.problem}</p></div>
            {c.tried && <div><div className="text-[10px] text-[#374153] uppercase tracking-widest mb-1">What I tried</div><p className="text-[13px] text-[#aab4c3] leading-relaxed">{c.tried}</p></div>}
            {c.solution && <div><div className="text-[10px] text-[#374153] uppercase tracking-widest mb-1">Solution</div><p className="text-[13px] text-[#aab4c3] leading-relaxed">{c.solution}</p></div>}
            {c.relatedCommand && <pre className="font-mono text-[12px] text-[#8fb7e8] bg-[rgba(0,0,0,0.3)] rounded-lg px-3 py-2.5 border border-[rgba(214,173,58,0.1)]"><code>{c.relatedCommand}</code></pre>}
          </div>
        )
      }
      case 'task': {
        const c = item.content as { description?: string; items: TaskItem[] }
        const done = c.items.filter(t => t.done).length
        return (
          <div className="space-y-3">
            {c.description && <p className="text-[13px] text-[#6f7b8e]">{c.description}</p>}
            <div className="text-[12px] text-[#566276]">{done}/{c.items.length} completed</div>
            <div className="space-y-2">
              {c.items.map(t => (
                <div key={t.id} className="flex items-center gap-2">
                  <span className={`font-mono text-[11px] ${t.done ? 'text-emerald-400' : 'text-[#283140]'}`}>{t.done ? '✓' : '○'}</span>
                  <span className={`text-[13px] ${t.done ? 'text-[#374153] line-through' : 'text-[#aab4c3]'}`}>{t.label}</span>
                </div>
              ))}
            </div>
          </div>
        )
      }
      case 'link': {
        const c = item.content as { url: string; description?: string }
        return (
          <div className="space-y-2">
            <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-[#d6ad3a] hover:underline text-[13px] font-mono break-all">{c.url}</a>
            {c.description && <p className="text-[13px] text-[#8f9aab]">{c.description}</p>}
          </div>
        )
      }
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm" onClick={onClose}>
        <div className="w-[560px] max-h-[80vh] flex flex-col bg-[#0b0f18] border border-[rgba(255,255,255,0.1)] rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
          <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b border-[rgba(255,255,255,0.06)]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono text-[#566276] capitalize">{item.type}</span>
                {item.environment && <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${item.environment === 'PROD' ? 'text-red-400 bg-red-400/10 border-red-400/25' : item.environment === 'STAGE' ? 'text-amber-400 bg-amber-400/10 border-amber-400/25' : 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25'}`}>{item.environment}</span>}
              </div>
              <h2 className="text-[16px] font-semibold text-[#dce3ee]">{item.title}</h2>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {item.tags.map(t => <Tag key={t} label={t} />)}
              </div>
            </div>
            <button onClick={onClose} className="w-6 h-6 rounded-md flex items-center justify-center text-[#566276] hover:text-[#8f9aab] hover:bg-[rgba(255,255,255,0.06)] text-[11px] transition-colors shrink-0">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {renderContent()}<AttachmentList attachments={item.attachments} />
            {(item.history?.length ?? 0) > 0 && (
              <div className="mt-5 pt-4 border-t border-[rgba(255,255,255,0.06)]">
                <button onClick={() => setShowHistory(v => !v)} className="text-[11px] text-[#8fb7e8] hover:text-[#9cc1ee] transition-colors">
                  {showHistory ? 'Hide history' : `History (${item.history?.length ?? 0})`}
                </button>
                {showHistory && <div className="mt-2 space-y-1.5 max-h-52 overflow-y-auto">
                  {(item.history ?? []).map(v => (
                    <div key={v.id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] text-[#aab4c3] truncate">{v.title}</div>
                        <div className="text-[10px] text-[#374153] font-mono">{new Date(v.savedAt).toLocaleString()}</div>
                      </div>
                      <button onClick={() => { restoreItemVersion(item.id, v.id); onClose() }} className="px-2 py-1 rounded text-[10px] text-[#8fb7e8] hover:bg-[rgba(214,173,58,.1)]">Restore</button>
                    </div>
                  ))}
                </div>}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 px-5 py-3.5 border-t border-[rgba(255,255,255,0.06)] bg-[rgba(0,0,0,0.2)] shrink-0">
            <button onClick={() => { onEdit(item); onClose() }} className="px-3 py-1.5 rounded-lg text-[12px] text-[#6f7b8e] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Edit</button>
            <button onClick={() => { pinItem(item.id, !item.pinned); onClose() }} className={`px-3 py-1.5 rounded-lg text-[12px] transition-colors ${item.pinned ? 'text-[#d6ad3a] hover:bg-[rgba(214,173,58,0.1)]' : 'text-[#6f7b8e] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.05)]'}`}>{item.pinned ? 'Unpin' : 'Pin'}</button>
            <button onClick={() => { duplicateItem(item.id); onClose() }} className="px-3 py-1.5 rounded-lg text-[12px] text-[#6f7b8e] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Duplicate</button>
            <button onClick={() => { archiveItem(item.id); onClose() }} className="px-3 py-1.5 rounded-lg text-[12px] text-[#6f7b8e] hover:text-[#aab4c3] hover:bg-[rgba(255,255,255,0.05)] transition-colors">Archive</button>
            <button onClick={() => setConfirmDelete(true)} className="px-3 py-1.5 rounded-lg text-[12px] text-red-400 hover:bg-red-400/10 transition-colors ml-auto">Delete</button>
          </div>
        </div>
      </div>
      {confirmDelete && (
        <ConfirmModal
          title={`Delete "${item.title}"?`}
          body="This item will be permanently removed."
          confirmLabel="Delete"
          onConfirm={() => { deleteItem(item.id); onClose() }}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </>
  )
}
