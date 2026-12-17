export type Env = 'DEV' | 'STAGE' | 'PROD' | null
export type ItemType = 'note' | 'command' | 'credential' | 'prompt' | 'problem' | 'task' | 'link' | 'canvas'
export type ProblemStatus = 'open' | 'investigating' | 'solved'
export type AITool = 'ChatGPT' | 'Claude' | 'Codex' | 'Gemini' | 'Generic'
export type Theme = 'dark' | 'light' | 'system'
export type Tab = 'Overview' | 'Notes' | 'Commands' | 'Credentials' | 'Problems' | 'Prompts' | 'Tasks'

export interface TaskItem { id: string; label: string; done: boolean }
export interface Attachment { id: string; name: string; path: string; mime: string; size: number; createdAt: string }
export interface CanvasElement {
  id: string
  kind: 'pen' | 'rect' | 'arrow' | 'text'
  points?: Array<{ x: number; y: number }>
  x?: number; y?: number; x2?: number; y2?: number
  text?: string
}

export interface NoteContent { text: string; elements?: CanvasElement[] }
export interface CommandContent { command: string; description?: string }
export interface CredentialContent {
  host: string; port: string; username: string; password: string
  database?: string; notes?: string
  sshEnabled?: boolean
  sshPort?: string
  sshKeyPath?: string
  sshAuthMode?: 'password' | 'key'
  sshFavorite?: boolean
  sshLastConnectedAt?: string
}

export interface PromptContent { text: string; aiTool?: AITool }
export interface ProblemContent {
  status: ProblemStatus; problem: string
  tried?: string; solution?: string; relatedCommand?: string
}
export interface TaskContent { description?: string; items: TaskItem[] }
export interface LinkContent { url: string; description?: string }
export interface CanvasContent { elements: CanvasElement[] }

export type ItemContent =
  | NoteContent | CommandContent | CredentialContent | PromptContent
  | ProblemContent | TaskContent | LinkContent | CanvasContent

export interface ItemVersion {
  id: string
  savedAt: string
  title: string
  environment: Env
  tags: string[]
  pinned: boolean
  quickGroup?: string
  content: ItemContent
}

export interface Item {
  id: string
  projectId: string | null
  type: ItemType
  title: string
  environment: Env
  tags: string[]
  pinned: boolean
  archived: boolean
  quickGroup?: string
  quickOrder?: number
  attachments?: Attachment[]
  history?: ItemVersion[]
  createdAt: string
  updatedAt: string
  content: ItemContent
}

export interface ProjectResume {
  currentFocus: string
  lastDone: string
  nextStep: string
  blocker: string
  notes: string
  updatedAt: string
}

export interface ProjectContext {
  summary: string
  stack: string[]
  architecture: string
  rules: string[]
  currentState: string
  currentProblem: string
  nextTask: string
  usefulUrls: string[]
  notes: string
}

export interface Project {
  id: string
  name: string
  description: string
  color: string
  stack: string[]
  defaultEnvironment: Env
  context: ProjectContext
  resume?: ProjectResume
  createdAt: string
  updatedAt: string
}

export interface Settings {
  theme: Theme
  defaultEnvironment: Env
  lockCredentials: boolean
  autoHidePasswords: boolean
  sidebarCollapsed: boolean
  scratchpad?: string
}

export interface Workspace {
  projects: Project[]
  items: Item[]
  settings: Settings
}

export interface Toast {
  id: string
  message: string
  type?: 'success' | 'info' | 'error'
}
