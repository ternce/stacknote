import type { Workspace } from './types'

const KEY = 'stacknote_workspace_v2'
const TAURI_MARKER = '__TAURI_INTERNALS__'

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && TAURI_MARKER in window
}

async function invokeNative<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core')
  return invoke<T>(command, args)
}

function isWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<Workspace>
  return Array.isArray(candidate.projects) && Array.isArray(candidate.items) && !!candidate.settings
}

function readBrowserCache(): Workspace | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isWorkspace(parsed) ? parsed : null
  } catch {
    return null
  }
}

function writeBrowserCache(workspace: Workspace): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(workspace))
  } catch {
    // Browser cache is only a fallback. Native SQLite remains authoritative in Tauri.
  }
}

export const storageService = {
  isNative(): boolean {
    return isTauriRuntime()
  },

  /**
   * Synchronous bootstrap cache so React can paint immediately.
   * In the desktop build hydrate() replaces this with SQLite data.
   */
  load(): Workspace | null {
    // Never keep plaintext credential values in WebView localStorage in desktop mode.
    return isTauriRuntime() ? null : readBrowserCache()
  },

  /** Load authoritative workspace state. */
  async hydrate(): Promise<Workspace | null> {
    if (!isTauriRuntime()) return readBrowserCache()

    // In desktop mode SQLite is authoritative. Never fall back to the demo/browser
    // cache on an error: doing so can make the seed workspace overwrite real data.
    return invokeNative<Workspace | null>('load_workspace')
  },

  /**
   * Browser: localStorage.
   * Desktop: local cache + SQLite through Tauri. Credential passwords are encrypted by Rust.
   */
  async save(workspace: Workspace): Promise<void> {
    if (!isTauriRuntime()) {
      writeBrowserCache(workspace)
      return
    }
    await invokeNative<void>('save_workspace', { workspace })
  },

  async backendInfo(): Promise<{ mode: 'browser' | 'native'; databasePath?: string; encryption?: string }> {
    if (!isTauriRuntime()) return { mode: 'browser' }
    return invokeNative('backend_info')
  },

  exportWorkspace(workspace: Workspace): void {
    const json = JSON.stringify(workspace, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'stacknote-workspace.json'
    a.click()
    URL.revokeObjectURL(url)
  },

  importWorkspace(): Promise<Workspace> {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json,application/json'
      input.onchange = () => {
        const file = input.files?.[0]
        if (!file) { reject(new Error('No file selected')); return }
        const reader = new FileReader()
        reader.onload = (e) => {
          try {
            const parsed: unknown = JSON.parse(e.target?.result as string)
            if (!isWorkspace(parsed)) throw new Error('Unsupported Stacknote workspace format')
            resolve(parsed)
          } catch (error) {
            reject(error instanceof Error ? error : new Error('Invalid file'))
          }
        }
        reader.onerror = () => reject(new Error('Could not read file'))
        reader.readAsText(file)
      }
      input.click()
    })
  },

  exportProjectMarkdown(project: Workspace['projects'][0], context: Workspace['projects'][0]['context'], items: Workspace['items']): void {
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'project'
    const pinnedCmds = items.filter(i => i.type === 'command' && i.pinned && !i.archived)
    const pinnedNotes = items.filter(i => i.type === 'note' && i.pinned && !i.archived)
    const lines: string[] = [
      `# ${project.name}`,
      '',
      ...(project.resume && (project.resume.currentFocus || project.resume.lastDone || project.resume.nextStep || project.resume.blocker || project.resume.notes) ? [
        `## Where was I?`,
        ...(project.resume.currentFocus ? [`### Current`, project.resume.currentFocus, ''] : []),
        ...(project.resume.lastDone ? [`### Last done`, project.resume.lastDone, ''] : []),
        ...(project.resume.nextStep ? [`### Next`, project.resume.nextStep, ''] : []),
        ...(project.resume.blocker ? [`### Blocker`, project.resume.blocker, ''] : []),
        ...(project.resume.notes ? [`### Resume note`, project.resume.notes, ''] : []),
      ] : []),
      `## Summary`,
      context.summary || '_No summary provided._',
      '',
      `## Stack`,
      ...(context.stack.length ? context.stack.map(s => `- ${s}`) : ['_Not specified._']),
      '',
      `## Architecture`,
      context.architecture || '_Not specified._',
      '',
      `## Important Rules`,
      ...(context.rules.length ? context.rules.map(r => `- ${r}`) : ['_None._']),
      '',
      `## Current State`,
      context.currentState || '_Not specified._',
      '',
      ...(context.currentProblem ? [`## Current Problem`, context.currentProblem, ''] : []),
      `## Next Task`,
      context.nextTask || '_Not specified._',
      '',
      ...(context.usefulUrls.length ? [`## Useful URLs`, ...context.usefulUrls.map(u => `- ${u}`), ''] : []),
      ...(pinnedCmds.length ? [
        `## Useful Commands`,
        ...pinnedCmds.map(c => `### ${c.title}\n\`\`\`\n${(c.content as { command: string }).command}\n\`\`\``),
        '',
      ] : []),
      ...(pinnedNotes.length ? [
        `## Relevant Notes`,
        ...pinnedNotes.map(n => `### ${n.title}\n${(n.content as { text: string }).text}`),
        '',
      ] : []),
    ]
    const md = lines.join('\n')
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${slug}-context.md`
    a.click()
    URL.revokeObjectURL(url)
  },
}

export async function saveAttachmentNative(itemId: string, name: string, mime: string, bytes: number[]): Promise<{ path: string }> {
  if (!isTauriRuntime()) throw new Error('Attachments require the desktop app')
  return invokeNative('save_attachment', { itemId, name, mime, bytes })
}

export async function readAttachmentNative(path: string): Promise<number[]> {
  if (!isTauriRuntime()) throw new Error('Attachments require the desktop app')
  return invokeNative('read_attachment', { path })
}

export async function deleteAttachmentNative(path: string): Promise<void> {
  if (!isTauriRuntime()) return
  await invokeNative('delete_attachment', { path })
}

export async function openSshTerminalNative(args: { host: string; username: string; port?: string; keyPath?: string }): Promise<void> {
  if (!isTauriRuntime()) throw new Error('SSH terminal launch is available in the desktop app only')
  await invokeNative<void>('open_ssh_terminal', {
    host: args.host,
    username: args.username,
    port: args.port || '22',
    keyPath: args.keyPath || null,
  })
}

export async function generateSshKeyNative(profileId: string): Promise<{ privateKeyPath: string; publicKey: string }> {
  if (!isTauriRuntime()) throw new Error('SSH key generation is available in the desktop app only')
  return invokeNative('generate_ssh_key', { profileId })
}

export async function setupSshOneClickNative(args: { profileId: string; host: string; username: string; port?: string; password: string }): Promise<{ privateKeyPath: string; publicKey: string }> {
  if (!isTauriRuntime()) throw new Error('One-click SSH setup is available in the desktop app only')
  return invokeNative('setup_ssh_one_click', {
    profileId: args.profileId,
    host: args.host,
    username: args.username,
    port: args.port || '22',
    password: args.password,
  })
}

export async function testSshKeyNative(args: { host: string; username: string; port?: string; keyPath: string }): Promise<boolean> {
  if (!isTauriRuntime()) throw new Error('SSH key test is available in the desktop app only')
  return invokeNative('test_ssh_key', { host: args.host, username: args.username, port: args.port || '22', keyPath: args.keyPath })
}
