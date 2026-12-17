import type { Workspace } from './types'

const now = new Date().toISOString()
const yday = new Date(Date.now() - 86400000).toISOString()
const week = new Date(Date.now() - 7 * 86400000).toISOString()

export const defaultWorkspace: Workspace = {
  projects: [
    {
      id: 'krp',
      name: 'KRP System',
      description: 'Border checkpoint management system',
      color: '#d6ad3a',
      stack: ['FastAPI', 'PostgreSQL', 'Flutter', 'Docker'],
      defaultEnvironment: 'PROD',
      context: {
        summary: 'Border checkpoint management system for tracking vehicle crossings and personnel logs.',
        stack: ['FastAPI', 'PostgreSQL', 'Flutter', 'Docker', 'Nginx'],
        architecture: 'Monolithic FastAPI backend, PostgreSQL for persistence, Flutter mobile app. Deployed via Docker Compose on a VPS behind Nginx reverse proxy.',
        rules: [
          'Always run migrations before restarting API',
          'Never modify production DB directly — use migration scripts',
          'JWT auth with refresh tokens in httpOnly cookies',
          'Mobile and web share the same API endpoints',
        ],
        currentState: 'Backend stable on PROD. Mobile app in Stage 7 — Moderation. Admin panel complete.',
        currentProblem: '',
        nextTask: 'Complete mobile moderation UI, run integration tests, deploy mobile build.',
        usefulUrls: ['https://api.krp-system.io', 'https://admin.krp-system.io'],
        notes: '',
      },
      createdAt: week,
      updatedAt: now,
    },
    {
      id: 'trust',
      name: 'Trust OS',
      description: 'Decentralized trust verification OS',
      color: '#22c55e',
      stack: ['Rust', 'gRPC', 'PostgreSQL'],
      defaultEnvironment: 'DEV',
      context: {
        summary: 'Decentralized trust verification layer built in Rust.',
        stack: ['Rust', 'gRPC', 'PostgreSQL'],
        architecture: '', rules: [], currentState: '', currentProblem: '',
        nextTask: '', usefulUrls: [], notes: '',
      },
      createdAt: week,
      updatedAt: yday,
    },
    {
      id: 'pharma',
      name: 'Pharmacy Pricing',
      description: 'Dynamic drug pricing engine',
      color: '#f59e0b',
      stack: ['Django', 'Redis', 'Vue'],
      defaultEnvironment: 'STAGE',
      context: {
        summary: 'Dynamic pricing engine for pharmaceutical products.',
        stack: ['Django', 'Redis', 'Vue'],
        architecture: '', rules: [], currentState: '', currentProblem: '',
        nextTask: '', usefulUrls: [], notes: '',
      },
      createdAt: week,
      updatedAt: week,
    },
    {
      id: 'movie',
      name: 'MoviePlatform',
      description: 'Video streaming platform',
      color: '#ec4899',
      stack: ['Node.js', 'MongoDB', 'React'],
      defaultEnvironment: 'DEV',
      context: {
        summary: 'Video streaming platform with subscription model.',
        stack: ['Node.js', 'MongoDB', 'React'],
        architecture: '', rules: [], currentState: '', currentProblem: '',
        nextTask: '', usefulUrls: [], notes: '',
      },
      createdAt: week,
      updatedAt: week,
    },
    {
      id: 'disc',
      name: 'Discipline Bot',
      description: 'Telegram productivity bot',
      color: '#06b6d4',
      stack: ['Python', 'SQLite', 'Telegram API'],
      defaultEnvironment: null,
      context: {
        summary: 'Personal Telegram bot for daily discipline tracking.',
        stack: ['Python', 'SQLite', 'Telegram API'],
        architecture: '', rules: [], currentState: '', currentProblem: '',
        nextTask: '', usefulUrls: [], notes: '',
      },
      createdAt: week,
      updatedAt: week,
    },
  ],
  items: [
    // KRP — Commands
    {
      id: 'cmd1', projectId: 'krp', type: 'command',
      title: 'Restart production API', environment: 'PROD',
      tags: ['docker', 'api'], pinned: true, archived: false,
      createdAt: week, updatedAt: now,
      content: { command: 'docker compose restart api', description: 'Restarts the API container after deployment or migrations.' },
    },
    {
      id: 'cmd2', projectId: 'krp', type: 'command',
      title: 'SSH into PROD server', environment: 'PROD',
      tags: ['ssh'], pinned: true, archived: false,
      createdAt: week, updatedAt: yday,
      content: { command: 'ssh ubuntu@10.10.1.77', description: 'SSH access to production VPS.' },
    },
    {
      id: 'cmd3', projectId: 'krp', type: 'command',
      title: 'Run DB migrations', environment: 'PROD',
      tags: ['migration', 'db'], pinned: false, archived: false,
      createdAt: week, updatedAt: week,
      content: { command: 'alembic upgrade head', description: 'Apply pending database migrations.' },
    },
    {
      id: 'cmd4', projectId: 'krp', type: 'command',
      title: 'View API logs', environment: 'PROD',
      tags: ['logs', 'docker'], pinned: true, archived: false,
      createdAt: week, updatedAt: yday,
      content: { command: 'docker compose logs -f api', description: 'Follow API container logs in real time.' },
    },
    {
      id: 'cmd5', projectId: 'krp', type: 'command',
      title: 'Deploy full stack', environment: 'PROD',
      tags: ['deploy', 'docker'], pinned: true, archived: false,
      createdAt: week, updatedAt: week,
      content: { command: 'docker compose up -d --build', description: 'Full stack rebuild and deploy.' },
    },
    // KRP — Credentials
    {
      id: 'cred1', projectId: 'krp', type: 'credential',
      title: 'PostgreSQL PROD', environment: 'PROD',
      tags: ['db'], pinned: true, archived: false,
      createdAt: week, updatedAt: yday,
      content: { host: '10.10.1.77', port: '5432', username: 'postgres', password: 'Kx#92mPq!7vL', database: 'krp', notes: 'Primary production database.' },
    },
    {
      id: 'cred2', projectId: 'krp', type: 'credential',
      title: 'PostgreSQL DEV', environment: 'DEV',
      tags: ['db'], pinned: false, archived: false,
      createdAt: week, updatedAt: week,
      content: { host: 'localhost', port: '5432', username: 'postgres', password: 'devpassword123', database: 'krp_dev' },
    },
    // KRP — Problems
    {
      id: 'prob1', projectId: 'krp', type: 'problem',
      title: '502 after deploy', environment: 'PROD',
      tags: ['backend', 'migration', 'docker'], pinned: false, archived: false,
      createdAt: week, updatedAt: yday,
      content: {
        status: 'solved',
        problem: 'API container did not start after migration. Health check failed, nginx returned 502.',
        tried: 'Restarted docker compose. Checked nginx config. Verified ports.',
        solution: 'Run migrations first with alembic upgrade head, then restart the API container. Ensure PostgreSQL is healthy before API starts.',
        relatedCommand: 'alembic upgrade head && docker compose restart api',
      },
    },
    {
      id: 'prob2', projectId: 'krp', type: 'problem',
      title: 'Mobile auth token not refreshing', environment: 'PROD',
      tags: ['auth', 'mobile'], pinned: false, archived: false,
      createdAt: yday, updatedAt: now,
      content: {
        status: 'investigating',
        problem: 'Flutter app fails to refresh JWT token after 1 hour. Users get logged out unexpectedly.',
        tried: 'Checked interceptor logic. Token refresh endpoint works in Postman.',
        solution: '',
        relatedCommand: '',
      },
    },
    // KRP — Prompts
    {
      id: 'prompt1', projectId: 'krp', type: 'prompt',
      title: 'Mobile responsive fix prompt', environment: null,
      tags: ['flutter', 'mobile'], pinned: false, archived: false,
      createdAt: week, updatedAt: yday,
      content: {
        text: 'Fix the mobile layout without changing desktop styles. Use media queries only for narrow screens. Keep the existing grid structure intact and avoid touching any desktop breakpoints.',
        aiTool: 'Claude',
      },
    },
    {
      id: 'prompt2', projectId: 'krp', type: 'prompt',
      title: 'Code review prompt', environment: null,
      tags: ['review', 'security'], pinned: false, archived: false,
      createdAt: week, updatedAt: week,
      content: {
        text: 'Review this code for security vulnerabilities, performance issues, and code quality. Focus on: SQL injection, unhandled exceptions, N+1 queries, missing input validation.',
        aiTool: 'ChatGPT',
      },
    },
    // KRP — Tasks
    {
      id: 'task1', projectId: 'krp', type: 'task',
      title: 'Stage 7 — Moderation', environment: null,
      tags: ['mobile'], pinned: false, archived: false,
      createdAt: week, updatedAt: now,
      content: {
        description: 'Mobile moderation UI implementation stage.',
        items: [
          { id: 't1a', label: 'Backend endpoint', done: true },
          { id: 't1b', label: 'DB migration', done: true },
          { id: 't1c', label: 'Admin UI', done: true },
          { id: 't1d', label: 'Mobile adaptation', done: false },
          { id: 't1e', label: 'Testing', done: false },
          { id: 't1f', label: 'Deploy', done: false },
        ],
      },
    },
    // KRP — Notes
    {
      id: 'note1', projectId: 'krp', type: 'note',
      title: 'Database migration notes', environment: null,
      tags: ['migration', 'db'], pinned: false, archived: false,
      createdAt: week, updatedAt: yday,
      content: {
        text: '## Migration Process\n\nAlways run in this order:\n1. Backup database\n2. Run `alembic upgrade head`\n3. Restart API\n\n**Important:** Never skip the backup step on PROD.\n\nCheck pending migrations with `alembic history --verbose`.',
      },
    },
    // KRP — Links
    {
      id: 'link1', projectId: 'krp', type: 'link',
      title: 'Production API', environment: 'PROD',
      tags: ['api'], pinned: true, archived: false,
      createdAt: week, updatedAt: week,
      content: { url: 'https://api.krp-system.io', description: 'Main production API base URL' },
    },
    {
      id: 'link2', projectId: 'krp', type: 'link',
      title: 'Admin Panel', environment: 'PROD',
      tags: ['admin'], pinned: false, archived: false,
      createdAt: week, updatedAt: week,
      content: { url: 'https://admin.krp-system.io', description: 'Admin dashboard' },
    },
    // Global Snippets (projectId: null)
    {
      id: 'snip1', projectId: null, type: 'command',
      title: 'Docker compose logs', environment: null,
      tags: ['docker'], pinned: false, archived: false,
      createdAt: week, updatedAt: week,
      content: { command: 'docker compose logs -f', description: 'Follow all docker compose service logs' },
    },
    {
      id: 'snip2', projectId: null, type: 'command',
      title: 'Git log pretty', environment: null,
      tags: ['git'], pinned: false, archived: false,
      createdAt: week, updatedAt: week,
      content: { command: 'git log --oneline --graph --decorate --all', description: 'Pretty git log with branch graph' },
    },
    {
      id: 'snip3', projectId: null, type: 'command',
      title: 'PostgreSQL connect', environment: null,
      tags: ['postgresql', 'db'], pinned: false, archived: false,
      createdAt: week, updatedAt: week,
      content: { command: 'psql -h localhost -U postgres -d mydb', description: 'Connect to PostgreSQL database' },
    },
    {
      id: 'snip4', projectId: null, type: 'command',
      title: 'Nginx reload', environment: null,
      tags: ['nginx', 'linux'], pinned: false, archived: false,
      createdAt: week, updatedAt: week,
      content: { command: 'sudo nginx -t && sudo systemctl reload nginx', description: 'Test and reload Nginx config' },
    },
  ],
  settings: {
    theme: 'dark',
    defaultEnvironment: 'PROD',
    lockCredentials: true,
    autoHidePasswords: true,
    sidebarCollapsed: false,
  },
}
