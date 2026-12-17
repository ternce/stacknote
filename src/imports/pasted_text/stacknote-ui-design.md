Create a polished desktop-first web application UI in React for a personal developer workspace called Stacknote.

The product is a lightweight personal tool for developers to quickly store and retrieve project-specific notes, server credentials, terminal commands, prompts, bugs, fixes, implementation stages, links, and project context.

The core philosophy is:

“Ctrl + K → type two words → instantly find what you need.”

Do NOT make it feel like a complex Notion clone, Jira, or enterprise dashboard. It should feel lightweight, fast, focused, technical, and premium.

Visual direction

Use a visual style inspired by:

Linear
Raycast
VS Code
Notion
modern developer tools

But keep the result original.

Use:

dark theme by default
near-black / dark charcoal backgrounds
subtle borders
slightly lighter elevated surfaces
soft shadows
clean modern typography
compact but comfortable spacing
rounded corners around 8–12px
minimal accent color, preferably blue, violet, or indigo
subtle hover and selected states
polished micro-interactions
no unnecessary gradients
no oversized marketing-style cards
no colorful corporate dashboard charts

The UI should look like a real developer productivity app that could be shipped as a Tauri desktop application.

App layout

Create a desktop application layout with:

1. Left sidebar

Width around 240px.

Top:

app logo / icon
product name: Stacknote
global search shortcut button:
“Search everything”
shortcut badge: Ctrl + K

Section:
PROJECTS

Example projects:

KRP System
Trust OS
Pharmacy Pricing
MoviePlatform
Discipline Bot

Each project should have:

small colored circle or icon
project name
active project highlighted

Bottom of project list:

“+ New project”

Below that include:

Global Snippets
Archive
Settings

At the very bottom:
small local-storage indicator:
“Local workspace”
with a green status dot.

2. Main project header

Selected project:
KRP System

Under the title show small metadata:
FastAPI · PostgreSQL · Flutter

On the right:
environment selector:
DEV / STAGE / PROD

PROD is currently selected.

Also include:

star / favorite icon
three-dot project menu
Add button
3. Project navigation

Under the project header add simple horizontal tabs:

Overview
Notes
Commands
Credentials
Problems
Prompts
Tasks

Overview is active.

Do not make these feel like heavy navigation pages. They are filters over project content.

4. Quick Access section

Title:
Quick Access

Show compact shortcut cards in one row / responsive grid.

Cards:

SSH PROD
Database
Deploy
API URL
Logs
Migrations

Each card should include:

small relevant icon
title
tiny category / environment label
subtle hover state
quick Copy button where relevant

These should be compact utility cards, not large dashboard widgets.

5. Recent activity / blocks

Below Quick Access create:
Recent

Display a vertically stacked feed of reusable content blocks.

Create several realistic examples.

Command block

Icon: terminal

Title:
Restart production API

Metadata:
Command · PROD · #docker · #api

Code:
docker compose restart api

Actions:

Copy
Pin
More

Use a proper monospace code area.

Credentials block

Icon: key / lock

Title:
PostgreSQL PROD

Fields:
Host: 10.10.1.77
Port: 5432
Database: krp
Username: postgres
Password: ••••••••••••

Actions:

Show
Copy
Pin

Make credentials visually protected and compact.

Problem / Fix block

Icon: bug

Title:
502 after deploy

Status pill:
Solved

Show collapsed summary:

Problem:
API container did not start after migration.

Solution:
Run migrations and restart API.

Tags:
#backend #migration #docker

Add a small “Open details” action.

Prompt block

Icon: sparkle / AI

Title:
Mobile responsive fix prompt

Preview:
“Fix the mobile layout without changing desktop styles…”

Actions:

Copy prompt
Open
Task / Stage block

Title:
Stage 7 — Moderation

Show compact progress:
3 / 6 completed

Checklist preview:
✓ Backend endpoint
✓ DB migration
✓ Admin UI
• Mobile adaptation
○ Testing
○ Deploy

6. Floating Quick Add

Place a floating button in the bottom-right:

Add note

Shortcut:
Ctrl + N

Clicking it should visually imply opening a quick-create modal.

7. Quick Add modal

Design the modal as part of the prototype.

Title:
Add to KRP System

Fields:

Type:
dropdown with:

Note
Command
Credential
Prompt
Problem / Fix
Task
Link

Title input

Content editor

Environment:

None
DEV
STAGE
PROD

Tags input

Pin toggle

Buttons:
Cancel
Save

For Command type show a monospace command editor.

8. Global command palette

Also design the Ctrl + K search state.

Centered overlay similar to Raycast / Linear command palette.

Input placeholder:
Search projects, commands, credentials, prompts…

Example search query:
krp postgres

Results grouped by project.

Example:

KRP SYSTEM

PostgreSQL PROD
Credential · PROD

Enter PostgreSQL container
Command · PROD

Database migration notes
Note · #migration

Each result should show:

icon
title
type
environment/tag metadata
shortcut/action hint on the right

Selected result has a subtle highlight.

Bottom helper bar:
↑↓ Navigate
↵ Open
Ctrl+C Copy
Esc Close

This command palette should be one of the strongest visual parts of the app.

9. Project Context page / panel

Create an additional state accessible from the project.

Section:
Project Context

Content:

Stack
FastAPI
PostgreSQL
React
Docker

Architecture
Short text description.

Important Rules
Bulleted project-specific rules.

Current State
Current implementation status.

Next Task
What should be done next.

Provide a prominent button:
Copy AI Context

Secondary button:
Export Markdown

This feature is intended for quickly pasting project context into ChatGPT, Claude, Codex, or another AI assistant.

Interaction requirements

Build this as an interactive React prototype.

Use reusable components for:

Sidebar
ProjectListItem
TopHeader
Tabs
QuickAccessCard
NoteBlock
CommandBlock
CredentialBlock
ProblemBlock
PromptBlock
TaskBlock
EnvironmentBadge
Tag
CommandPalette
QuickAddModal

Add believable interactions:

switch selected project
switch tabs
DEV / STAGE / PROD selector
hover states
open / close Quick Add
open / close Ctrl + K command palette
select command palette results
mask / reveal password
copy button feedback such as “Copied”
pin / unpin state
filters by block type
Responsive behavior

Primary target:
Desktop app, approximately 1440×900.

Also make the layout usable down to tablet widths.

For narrow screens:

sidebar can collapse to icons
Quick Access wraps
content stays readable

Do not prioritize mobile phone UI yet.

UX principles

Prioritize:

Speed
Searchability
Information density
Clear project separation
One-click copying
Minimal navigation depth
Strong keyboard-first workflow

Avoid:

excessive empty space
huge cards
dashboard charts
analytics
social features
collaboration UI
comments
calendars
notifications feed
enterprise admin elements

The final prototype should feel like a lightweight personal developer cockpit for quickly remembering everything about multiple software projects.