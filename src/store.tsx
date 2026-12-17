import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react'
import type { Workspace, Project, Item, ItemVersion, Settings, Toast, ItemType, Env, ProblemStatus, TaskItem, ProjectContext, ProjectResume } from './types'
import { storageService, deleteAttachmentNative } from './storage'
import { defaultWorkspace } from './seedData'

function uid() { return Math.random().toString(36).slice(2, 9) }
function ts() { return new Date().toISOString() }

interface AppState {
  workspace: Workspace
  toasts: Toast[]
  // actions
  // projects
  createProject: (data: Omit<Project, 'id' | 'context' | 'createdAt' | 'updatedAt'>) => Project
  updateProject: (id: string, data: Partial<Omit<Project, 'id' | 'createdAt'>>) => void
  deleteProject: (id: string) => void
  // items
  createItem: (data: Omit<Item, 'id' | 'createdAt' | 'updatedAt'>) => Item
  updateItem: (id: string, data: Partial<Omit<Item, 'id' | 'createdAt'>>) => void
  deleteItem: (id: string) => void
  archiveItem: (id: string) => void
  restoreItem: (id: string) => void
  permanentDeleteItem: (id: string) => void
  duplicateItem: (id: string) => void
  pinItem: (id: string, pinned: boolean) => void
  moveItem: (id: string, projectId: string | null) => void
  toggleTaskItem: (itemId: string, taskId: string) => void
  addTaskChecklistItem: (itemId: string, label: string) => void
  removeTaskChecklistItem: (itemId: string, taskId: string) => void
  renameTaskChecklistItem: (itemId: string, taskId: string, label: string) => void
  restoreItemVersion: (itemId: string, versionId: string) => void
  // problem status
  setProblemStatus: (itemId: string, status: ProblemStatus) => void
  // project context
  updateProjectContext: (projectId: string, ctx: Partial<ProjectContext>) => void
  updateProjectResume: (projectId: string, resume: Partial<ProjectResume>) => void
  // settings
  updateSettings: (s: Partial<Settings>) => void
  // workspace ops
  exportWorkspace: () => void
  importWorkspace: () => void
  resetDemoData: () => void
  exportProjectMarkdown: (projectId: string) => void
  // toasts
  toast: (message: string, type?: Toast['type']) => void
  removeToast: (id: string) => void
}

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  // Browser preview may synchronously restore localStorage. Native/Tauri deliberately
  // starts with the seed only as an in-memory placeholder and does not render it until
  // SQLite hydration has completed successfully.
  const [workspace, setWorkspace] = useState<Workspace>(() => {
    const saved = storageService.load()
    return saved ?? defaultWorkspace
  })
  const [toasts, setToasts] = useState<Toast[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [startupError, setStartupError] = useState<string | null>(null)
  const [persistenceErrorShown, setPersistenceErrorShown] = useState(false)
  const saveQueue = useRef<Promise<void>>(Promise.resolve())

  // SQLite is authoritative on desktop. A failed load MUST NOT enable persistence,
  // otherwise the bundled Figma seed could overwrite the real database.
  useEffect(() => {
    let cancelled = false

    const boot = async () => {
      try {
        const saved = await storageService.hydrate()
        if (cancelled) return

        if (saved) {
          setWorkspace(saved)
        } else {
          // True first launch: initialize SQLite exactly once with the demo workspace.
          await storageService.save(defaultWorkspace)
          if (cancelled) return
          setWorkspace(defaultWorkspace)
        }
        setStartupError(null)
        setHydrated(true)
      } catch (error) {
        console.error('[Stacknote] Workspace hydration failed', error)
        if (!cancelled) {
          setStartupError(error instanceof Error ? error.message : String(error))
          setHydrated(false)
        }
      }
    }

    void boot()
    return () => { cancelled = true }
  }, [])

  // Serialize writes so an older async save can never finish after a newer one and
  // restore stale state. There is intentionally no debounce: this is a small local app.
  useEffect(() => {
    if (!hydrated) return
    const snapshot = workspace
    saveQueue.current = saveQueue.current
      .catch(() => undefined)
      .then(() => storageService.save(snapshot))
      .then(() => {
        setPersistenceErrorShown(false)
      })
      .catch(error => {
        console.error('[Stacknote] Workspace save failed', error)
        if (!persistenceErrorShown) {
          const id = uid()
          setToasts(t => [...t, { id, message: 'Could not save workspace to disk', type: 'error' }])
          setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 7000)
          setPersistenceErrorShown(true)
        }
      })
  }, [workspace, hydrated, persistenceErrorShown])

  const toast = useCallback((message: string, type: Toast['type'] = 'success') => {
    const id = uid()
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000)
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts(t => t.filter(x => x.id !== id))
  }, [])

  // Projects
  const createProject = useCallback((data: Omit<Project, 'id' | 'context' | 'createdAt' | 'updatedAt'>): Project => {
    const now = ts()
    const proj: Project = {
      ...data,
      id: uid(),
      context: { summary: '', stack: data.stack ?? [], architecture: '', rules: [], currentState: '', currentProblem: '', nextTask: '', usefulUrls: [], notes: '' },
      resume: { currentFocus: '', lastDone: '', nextStep: '', blocker: '', notes: '', updatedAt: now },
      createdAt: now,
      updatedAt: now,
    }
    setWorkspace(w => ({ ...w, projects: [...w.projects, proj] }))
    toast(`Project "${proj.name}" created`)
    return proj
  }, [toast])

  const updateProject = useCallback((id: string, data: Partial<Omit<Project, 'id' | 'createdAt'>>) => {
    setWorkspace(w => ({
      ...w,
      projects: w.projects.map(p => p.id === id ? { ...p, ...data, updatedAt: ts() } : p),
    }))
  }, [])

  const deleteProject = useCallback((id: string) => {
    setWorkspace(w => ({
      ...w,
      projects: w.projects.filter(p => p.id !== id),
      items: w.items.filter(i => i.projectId !== id),
    }))
    toast('Project deleted')
  }, [toast])

  // Items
  const createItem = useCallback((data: Omit<Item, 'id' | 'createdAt' | 'updatedAt'>): Item => {
    const now = ts()
    const item: Item = { ...data, id: uid(), createdAt: now, updatedAt: now }
    setWorkspace(w => ({ ...w, items: [item, ...w.items] }))
    return item
  }, [])

  const updateItem = useCallback((id: string, data: Partial<Omit<Item, 'id' | 'createdAt'>>) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => {
        if (i.id !== id) return i
        const shouldVersion = i.type !== 'credential' && ('content' in data || 'title' in data || 'tags' in data || 'environment' in data)
        const version: ItemVersion | null = shouldVersion ? {
          id: uid(),
          savedAt: ts(),
          title: i.title,
          environment: i.environment,
          tags: [...i.tags],
          pinned: i.pinned,
          quickGroup: i.quickGroup,
          content: JSON.parse(JSON.stringify(i.content)),
        } : null
        const history = version ? [version, ...(i.history ?? [])].slice(0, 30) : (i.history ?? [])
        return { ...i, ...data, history, updatedAt: ts() }
      }),
    }))
  }, [])

  const restoreItemVersion = useCallback((itemId: string, versionId: string) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => {
        if (i.id !== itemId) return i
        const v = (i.history ?? []).find(h => h.id === versionId)
        if (!v) return i
        const current: ItemVersion = {
          id: uid(), savedAt: ts(), title: i.title, environment: i.environment,
          tags: [...i.tags], pinned: i.pinned, quickGroup: i.quickGroup,
          content: JSON.parse(JSON.stringify(i.content)),
        }
        return {
          ...i,
          title: v.title,
          environment: v.environment,
          tags: [...v.tags],
          pinned: v.pinned,
          quickGroup: v.quickGroup,
          content: JSON.parse(JSON.stringify(v.content)),
          history: [current, ...(i.history ?? []).filter(h => h.id !== versionId)].slice(0, 30),
          updatedAt: ts(),
        }
      }),
    }))
    toast('Version restored')
  }, [toast])

  const deleteItem = useCallback((id: string) => {
    setWorkspace(w => {
      const target = w.items.find(i => i.id === id)
      target?.attachments?.forEach(a => { void deleteAttachmentNative(a.path).catch(() => {}) })
      return { ...w, items: w.items.filter(i => i.id !== id) }
    })
    toast('Deleted')
  }, [toast])

  const archiveItem = useCallback((id: string) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => i.id === id ? { ...i, archived: true, pinned: false, updatedAt: ts() } : i),
    }))
    toast('Archived')
  }, [toast])

  const restoreItem = useCallback((id: string) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => i.id === id ? { ...i, archived: false, updatedAt: ts() } : i),
    }))
    toast('Restored from archive')
  }, [toast])

  const permanentDeleteItem = useCallback((id: string) => {
    setWorkspace(w => {
      const target = w.items.find(i => i.id === id)
      target?.attachments?.forEach(a => { void deleteAttachmentNative(a.path).catch(() => {}) })
      return { ...w, items: w.items.filter(i => i.id !== id) }
    })
    toast('Permanently deleted')
  }, [toast])

  const duplicateItem = useCallback((id: string) => {
    setWorkspace(w => {
      const original = w.items.find(i => i.id === id)
      if (!original) return w
      const now = ts()
      const copy: Item = { ...original, id: uid(), title: original.title + ' copy', pinned: false, createdAt: now, updatedAt: now }
      return { ...w, items: [copy, ...w.items] }
    })
    toast('Duplicated')
  }, [toast])

  const pinItem = useCallback((id: string, pinned: boolean) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => i.id === id ? { ...i, pinned, updatedAt: ts() } : i),
    }))
    toast(pinned ? 'Pinned to Quick Access' : 'Unpinned')
  }, [toast])

  const moveItem = useCallback((id: string, projectId: string | null) => {
    setWorkspace(w => {
      const targetName = projectId
        ? w.projects.find(p => p.id === projectId)?.name ?? projectId
        : 'Global Snippets'
      const updated = w.items.map(i => i.id === id ? { ...i, projectId, updatedAt: ts() } : i)
      return { ...w, items: updated }
    })
    const targetName = projectId
      ? workspace.projects.find(p => p.id === projectId)?.name ?? 'project'
      : 'Global Snippets'
    toast(`Moved to ${targetName}`)
  }, [toast, workspace.projects])

  const toggleTaskItem = useCallback((itemId: string, taskId: string) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => {
        if (i.id !== itemId || i.type !== 'task') return i
        const content = i.content as { items: TaskItem[]; description?: string }
        return {
          ...i,
          updatedAt: ts(),
          content: {
            ...content,
            items: content.items.map(t => t.id === taskId ? { ...t, done: !t.done } : t),
          },
        }
      }),
    }))
  }, [])

  const addTaskChecklistItem = useCallback((itemId: string, label: string) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => {
        if (i.id !== itemId || i.type !== 'task') return i
        const content = i.content as { items: TaskItem[]; description?: string }
        return {
          ...i,
          updatedAt: ts(),
          content: { ...content, items: [...content.items, { id: uid(), label, done: false }] },
        }
      }),
    }))
  }, [])

  const removeTaskChecklistItem = useCallback((itemId: string, taskId: string) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => {
        if (i.id !== itemId || i.type !== 'task') return i
        const content = i.content as { items: TaskItem[]; description?: string }
        return {
          ...i,
          updatedAt: ts(),
          content: { ...content, items: content.items.filter(t => t.id !== taskId) },
        }
      }),
    }))
  }, [])

  const renameTaskChecklistItem = useCallback((itemId: string, taskId: string, label: string) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => {
        if (i.id !== itemId || i.type !== 'task') return i
        const content = i.content as { items: TaskItem[]; description?: string }
        return {
          ...i,
          updatedAt: ts(),
          content: { ...content, items: content.items.map(t => t.id === taskId ? { ...t, label } : t) },
        }
      }),
    }))
  }, [])

  const setProblemStatus = useCallback((itemId: string, status: ProblemStatus) => {
    setWorkspace(w => ({
      ...w,
      items: w.items.map(i => {
        if (i.id !== itemId || i.type !== 'problem') return i
        const content = i.content as import('./types').ProblemContent
        return { ...i, updatedAt: ts(), content: { ...content, status } } as Item
      }),
    }))
    toast(status === 'solved' ? 'Marked as solved' : `Status: ${status}`)
  }, [toast])

  const updateProjectContext = useCallback((projectId: string, ctx: Partial<ProjectContext>) => {
    setWorkspace(w => ({
      ...w,
      projects: w.projects.map(p => p.id === projectId ? { ...p, context: { ...p.context, ...ctx }, updatedAt: ts() } : p),
    }))
    toast('Context saved')
  }, [toast])

  const updateProjectResume = useCallback((projectId: string, resume: Partial<ProjectResume>) => {
    const now = ts()
    setWorkspace(w => ({
      ...w,
      projects: w.projects.map(p => {
        if (p.id !== projectId) return p
        const existing: ProjectResume = p.resume ?? { currentFocus: '', lastDone: '', nextStep: '', blocker: '', notes: '', updatedAt: now }
        return { ...p, resume: { ...existing, ...resume, updatedAt: now }, updatedAt: now }
      }),
    }))
    toast('Project resume saved')
  }, [toast])

  const updateSettings = useCallback((s: Partial<Settings>) => {
    setWorkspace(w => ({ ...w, settings: { ...w.settings, ...s } }))
  }, [])

  const exportWorkspace = useCallback(() => {
    storageService.exportWorkspace(workspace)
    toast('Workspace exported')
  }, [workspace, toast])

  const importWorkspace = useCallback(() => {
    storageService.importWorkspace()
      .then(ws => { setWorkspace(ws); return storageService.save(ws) })
      .then(() => toast('Workspace imported'))
      .catch(() => toast('Import failed', 'error'))
  }, [toast])

  const resetDemoData = useCallback(() => {
    setWorkspace(defaultWorkspace)
    toast('Demo data restored')
  }, [toast])

  const exportProjectMarkdown = useCallback((projectId: string) => {
    const project = workspace.projects.find(p => p.id === projectId)
    if (!project) return
    const items = workspace.items.filter(i => i.projectId === projectId && !i.archived)
    storageService.exportProjectMarkdown(project, project.context, items)
    toast('Markdown exported')
  }, [workspace, toast])

  if (startupError) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#04060b', color: '#e7f0ed', padding: 32 }}>
        <div style={{ maxWidth: 620, border: '1px solid #1d302b', borderRadius: 14, padding: 24, background: '#09110f' }}>
          <h2 style={{ margin: 0, marginBottom: 10 }}>Stacknote could not open your local database</h2>
          <p style={{ color: '#97a4b6', marginTop: 0 }}>Your existing data was not overwritten. Close Stacknote and open it again. If this keeps happening, copy the error below.</p>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', background: '#050908', border: '1px solid #182724', borderRadius: 10, padding: 12 }}>{startupError}</pre>
        </div>
      </div>
    )
  }

  if (!hydrated) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#04060b', color: '#97a4b6' }}>
        Loading local workspace…
      </div>
    )
  }

  return (
    <AppContext.Provider value={{
      workspace, toasts,
      createProject, updateProject, deleteProject,
      createItem, updateItem, deleteItem, archiveItem, restoreItem, permanentDeleteItem,
      duplicateItem, pinItem, moveItem,
      toggleTaskItem, addTaskChecklistItem, removeTaskChecklistItem, renameTaskChecklistItem, restoreItemVersion,
      setProblemStatus, updateProjectContext, updateProjectResume, updateSettings,
      exportWorkspace, importWorkspace, resetDemoData, exportProjectMarkdown,
      toast, removeToast,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be inside AppProvider')
  return ctx
}
