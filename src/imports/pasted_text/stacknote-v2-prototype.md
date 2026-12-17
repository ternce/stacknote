Continue working on the existing **Stacknote React application**.

IMPORTANT:

Do NOT redesign the application from scratch.

Preserve the current:

* visual style
* dark theme
* layout
* sidebar
* typography
* spacing
* cards
* project structure
* overall UX direction

This is **V2: Functional Prototype**.

The primary goal is to make the existing application feel like a real working product.

Every visible interactive element should perform a logical action.

There should be:

**NO dead buttons.
NO fake controls.
NO decorative actions that do nothing.**

Use React state and local mock data to simulate the full application behavior.

No backend is required yet.

---

# 1. APPLICATION STATE

Create proper React state for:

* projects
* selected project
* notes / blocks
* commands
* credentials
* prompts
* problems
* tasks
* links
* project context
* environments
* tags
* pinned items
* archived items
* search
* currently selected tab

All user actions should update the UI immediately.

The prototype should behave as if the application were connected to a local database.

---

# 2. PROJECT MANAGEMENT

Make the project sidebar fully functional.

Users must be able to:

* select a project
* create a project
* edit a project
* rename a project
* change project icon
* change project color
* archive a project
* delete a project

Clicking:

**+ New project**

should open a modal.

Fields:

Project name

Description

Technology stack

Color

Icon

Default environment

Example:

Name:
KRP System

Description:
Border checkpoint management system

Stack:
FastAPI, PostgreSQL, Flutter, Docker

Default environment:
PROD

Buttons:

Cancel
Create project

After creation:

* add the project to the sidebar
* automatically select it
* show its empty workspace

---

# 3. PROJECT MENU

Make the three-dot menu beside the project title functional.

Options:

* Edit project
* Project Context
* Duplicate project
* Archive project
* Delete project

Delete should require confirmation.

Example:

Delete “KRP System”?

This project and its local notes will be removed.

Cancel
Delete

---

# 4. TABS MUST WORK

Current tabs:

Overview
Notes
Commands
Credentials
Problems
Prompts
Tasks

Make each one functional.

Do NOT show only generic empty states.

Each tab should filter the current project's blocks.

### Overview

Show:

* Quick Access
* pinned items
* recent items
* current task/stage
* recently updated content

### Notes

Show only:
Note blocks.

### Commands

Show only:
Command blocks.

### Credentials

Show only:
Credential blocks.

### Problems

Show:
Problem / Fix blocks.

Allow status filters:

All
Open
Investigating
Solved

### Prompts

Show:
Prompt blocks.

### Tasks

Show:
Task / Stage blocks.

If a category actually contains no items, then show the empty state with:

“Create first Command”

or equivalent.

---

# 5. QUICK ADD — FULL CRUD

The existing Quick Add modal should become fully functional.

Support these content types:

* Note
* Command
* Credential
* Prompt
* Problem / Fix
* Task
* Link

When the user saves an item:

1. create it in React state
2. attach it to the current project
3. close the modal
4. immediately show the new item
5. update Recent
6. update search results

---

# 6. TYPE-SPECIFIC FORMS

Do not use the exact same form for every item type.

Create appropriate fields.

## Note

Title

Markdown / text content

Environment optional

Tags

Pinned

---

## Command

Title

Command

Description optional

Environment

Tags

Pinned

Example:

Title:
Restart production API

Command:
docker compose restart api

---

## Credential

Title

Environment

Host

Port

Username

Password

Database optional

Additional notes optional

Tags

Pinned

Credential values should remain masked by default.

---

## Prompt

Title

Prompt content

AI tool optional:

* ChatGPT
* Claude
* Codex
* Gemini
* Generic

Tags

Pinned

---

## Problem / Fix

Title

Status:

* Open
* Investigating
* Solved

Problem description

What I tried

Solution

Related command optional

Tags

---

## Task

Title

Description

Checklist items

Environment optional

Tags

Allow adding and removing checklist rows.

---

## Link

Title

URL

Description

Tags

Pinned

---

# 7. EDIT EXISTING ITEMS

Every item/block should have a three-dot menu.

Options:

Edit
Duplicate
Pin / Unpin
Move to project
Archive
Delete

Make all options functional.

### Edit

Open the same modal populated with current values.

Saving should update the item.

### Duplicate

Create a copy:

Example:

Restart production API

becomes:

Restart production API copy

### Move to project

Open project selector.

Move the item to another project.

### Archive

Remove from normal project views and place into Archive.

### Delete

Ask for confirmation and then remove.

---

# 8. QUICK ACCESS

Quick Access must be dynamic.

Only pinned items should appear here.

Allow:

* pin item
* unpin item
* reorder Quick Access items

If drag-and-drop is easy to implement, use it.

Otherwise provide:

Move left
Move right

in the item menu.

Clicking a Quick Access card should open the item.

Copy-capable cards should have a quick Copy action.

---

# 9. COMMAND BLOCK

Make all actions work.

Required actions:

Copy command

Edit

Pin / Unpin

Duplicate

Archive

Delete

On Copy:

temporarily change the button to:

✓ Copied

Then restore it.

Clicking the code area can also copy the command.

---

# 10. CREDENTIAL BLOCK

Credential cards must be fully functional.

Actions:

Show password
Hide password
Copy password
Copy username
Copy host
Copy connection string
Edit
Pin
Archive
Delete

Example PostgreSQL connection string:

postgresql://postgres:PASSWORD@10.10.1.77:5432/krp

Do not permanently reveal the password when navigating away.

Passwords should return to masked state.

Add a small visual security indicator:

Locked

or

Sensitive

---

# 11. PROBLEM / FIX WORKFLOW

Problem blocks should support:

Collapsed state

Expanded state

Status changes

Statuses:

Open
Investigating
Solved

When expanded show:

Problem

What I tried

Solution

Related commands

Tags

Created date

Updated date

Actions:

Edit
Mark solved
Reopen
Copy solution
Duplicate
Archive
Delete

If Mark Solved is clicked:

change the badge immediately.

---

# 12. TASKS MUST BE INTERACTIVE

Tasks should not be static previews.

Users should be able to:

* check checklist item
* uncheck checklist item
* add checklist item
* remove checklist item
* rename checklist item
* edit task
* delete task

Progress should recalculate automatically.

Example:

3 / 6 completed

50%

Checking another item should immediately update:

4 / 6

67%

If all items are checked:

show:

Completed

---

# 13. PROMPTS

Prompt cards should support:

Copy prompt

Open full prompt

Edit

Duplicate

Pin

Archive

Delete

Include AI tool badge where appropriate.

Example:

ChatGPT

Claude

Codex

Add action:

**Copy with Project Context**

This should concatenate:

Project Context

*

Prompt

and copy the combined text.

---

# 14. NOTES

Notes should support lightweight Markdown-style formatting.

At minimum support visually:

* headings
* bold
* bullet lists
* numbered lists
* inline code
* code blocks

Full rich text editing is not necessary yet.

Allow:

Edit
Duplicate
Pin
Archive
Delete

---

# 15. LINKS

Link cards should be usable.

Actions:

Open link
Copy URL
Edit
Pin
Archive
Delete

Opening can use:

window.open

for the prototype.

Show hostname below the title.

Example:

krpprod.site

---

# 16. ENVIRONMENT FILTER

The DEV / STAGE / PROD selector should now affect displayed content.

When selected:

PROD

show:

* PROD content
* content without an environment

Do not show DEV/STAGE-only content.

Same rule for other environments.

Add:

ALL

option if it improves usability.

Environment badges should remain clearly visible.

---

# 17. SEARCH / COMMAND PALETTE

Expand Ctrl + K into a true global search.

Search across:

* project names
* item titles
* note content
* commands
* credentials metadata
* prompts
* problems
* tags
* project context

Do NOT search password values.

Results should update live while typing.

Support keyboard:

Ctrl + K = open

Esc = close

Arrow Down = next item

Arrow Up = previous item

Enter = open selected result

Ctrl + C = copy primary value when possible

Examples:

For Command:
copy command

Credential:
copy connection string

Prompt:
copy prompt

Link:
copy URL

---

# 18. COMMAND PALETTE ACTION MODE

Add simple actions to Ctrl + K.

If the query starts with:

>

show app commands.

Example:

> new

Results:

New Note
New Command
New Credential
New Project

Other actions:

Go to Settings
Go to Archive
Switch Project
Toggle Sidebar

Selecting an action should execute it.

---

# 19. TAGS

Make tags functional.

Clicking a tag should filter content by that tag.

Example:

#docker

should show all current project items tagged docker.

Provide active filter indicator:

Filtered by #docker

Clear filter ×

Quick Add should support adding multiple tags.

---

# 20. RECENT ITEMS

Recent should dynamically sort items by updated date.

Editing an item should move it to the top.

Creating an item should move it to the top.

Limit Overview Recent section to approximately:

8–10 items.

Provide:

View all

---

# 21. ARCHIVE

Make Archive in the sidebar functional.

Archive page should show archived:

* Notes
* Commands
* Credentials
* Problems
* Prompts
* Tasks
* Links

Actions:

Restore
Delete permanently

Allow search within archived content.

---

# 22. GLOBAL SNIPPETS

Make Global Snippets functional.

These are reusable content items not associated with one project.

Example categories:

Docker

Git

PostgreSQL

Linux

Nginx

Example snippet:

Title:
Docker compose logs

Command:
docker compose logs -f

Users should be able to:

Create snippet
Edit snippet
Delete snippet
Copy snippet
Pin snippet

Global snippets should appear in Ctrl + K search.

---

# 23. PROJECT CONTEXT — EDITABLE

Project Context should not be static.

Add Edit button.

Editable sections:

Project Summary

Stack

Architecture

Important Rules

Current State

Current Problem

Next Task

Useful URLs

Other Notes

Save changes in application state.

---

# 24. COPY AI CONTEXT

Make Copy AI Context generate a clean Markdown document.

Example format:

# KRP System

## Project Summary

...

## Stack

* FastAPI
* PostgreSQL
* Flutter
* Docker

## Architecture

...

## Important Rules

...

## Current State

...

## Current Problem

...

## Next Task

...

## Useful Commands

Include several pinned project commands.

## Relevant Notes

Include relevant pinned notes.

Copy the resulting Markdown.

Show feedback:

AI Context Copied ✓

---

# 25. EXPORT MARKDOWN

The existing Export Markdown button should perform a real browser-side export.

Generate a Markdown file using current project information.

Filename:

krp-system-context.md

Use Blob + temporary download URL.

No backend required.

---

# 26. SIDEBAR COLLAPSE

Current collapse behavior should remain functional.

Collapsed mode:

show project icons only.

Hover should reveal tooltip with project name.

Persist collapse state during the current React session.

---

# 27. KEYBOARD SHORTCUTS

Implement:

Ctrl + K
Global search

Ctrl + N
Quick Add

Ctrl + Shift + N
New Project

Esc
Close current modal / palette

Ctrl + S
Save when an edit/create modal is open

Do not trigger browser Save Page behavior when Ctrl + S is being used inside Stacknote.

---

# 28. TOAST FEEDBACK

Create a lightweight toast system.

Examples:

Command copied

Credential copied

Project created

Note saved

Moved to Trust OS

Archived

Restored from archive

Deleted

AI Context copied

Keep notifications minimal and non-intrusive.

---

# 29. EMPTY STATES

Every view must have an appropriate useful empty state.

For example Commands:

Terminal icon

“No commands yet”

“Save commands you repeatedly search for.”

Button:

* Add command

For Credentials:

“No credentials saved”

Button:

* Add credential

Do not use generic empty states everywhere.

---

# 30. SETTINGS PAGE

Make Settings functional enough for the prototype.

Sections:

## Appearance

Theme:

Dark
Light
System

Changing it should update the UI.

## Default Environment

DEV
STAGE
PROD

## Security

Lock credentials by default

toggle

Auto-hide revealed passwords

toggle

## Data

Export Workspace

Import Workspace

Reset Demo Data

For now Export Workspace can generate JSON from application state.

Import Workspace can accept a JSON file and restore the state.

---

# 31. LOCAL PROTOTYPE PERSISTENCE

If possible inside the current React environment, use browser localStorage to persist the prototype state.

Persist:

* projects
* blocks
* project context
* pinned items
* archived items
* settings
* sidebar state

When the application reloads, restore saved state.

Keep default demo data only for the first launch.

IMPORTANT:

Structure persistence cleanly so it can later be replaced with:

**Tauri + SQLite**

without rewriting the UI layer.

Create a simple storage abstraction such as:

storageService

with functions conceptually like:

loadWorkspace()

saveWorkspace()

exportWorkspace()

importWorkspace()

Do not tightly couple React components directly to localStorage.

---

# 32. DATA MODEL PREPARATION

Organize the prototype around reusable entities.

Suggested structure:

Project

* id
* name
* description
* icon
* color
* stack
* defaultEnvironment
* createdAt
* updatedAt

Item

* id
* projectId
* type
* title
* environment
* tags
* pinned
* archived
* createdAt
* updatedAt
* content

Different types can extend content with type-specific values.

This prototype will later migrate to SQLite.

Keep this future migration in mind.

---

# 33. DATES

Automatically maintain:

Created

Updated

Show human-friendly dates where appropriate:

Just now

5 min ago

Yesterday

Aug 20

Full date can appear in details.

---

# 34. CLICK BEHAVIOR

Make clicking cards consistent.

Clicking the primary body of an item should open a details view or expanded version.

Buttons inside the card should perform only their specific actions without accidentally opening the card.

Use proper event propagation behavior.

---

# 35. DETAILS VIEW

Create a reusable details modal or side panel for content.

Opening any item should show its complete information.

Example Command details:

Restart production API

Command

docker compose restart api

Description

Restarts the API container after deployment.

Environment

PROD

Tags

#docker
#api

Created

Updated

Actions:

Copy
Edit
Pin
Archive
Delete

Use the appropriate content for other item types.

---

# 36. UI QUALITY

Do not add unnecessary features or visual clutter.

Maintain the original Stacknote philosophy:

Fast.

Keyboard-first.

Dense but readable.

Developer-focused.

Local-first.

The application should feel closer to:

Linear + Raycast + a developer notebook

than to:

Notion + Jira + enterprise dashboard.

---

# 37. IMPORTANT IMPLEMENTATION RULE

Before finishing V2, inspect every visible:

* button
* icon button
* menu item
* tab
* project
* tag
* card
* link
* selector
* checkbox
* toggle
* keyboard shortcut

If it visually looks interactive, it must have a working behavior.

Remove any action that cannot be meaningfully implemented in the prototype.

Do not leave placeholder buttons.

---

# FINAL GOAL

The completed V2 should behave like a usable local developer notes application even though it currently uses mock/local browser data.

A user should realistically be able to:

1. Create a project
2. Save server credentials
3. Add shell commands
4. Add development notes
5. Track bugs and their solutions
6. Store AI prompts
7. Track implementation stages
8. Pin frequently used information
9. Search everything with Ctrl + K
10. Copy anything important in one click
11. Leave the app
12. Reopen it
13. Continue from where they stopped

Do not redesign Stacknote.

**Turn the existing V1 design into a complete interactive V2 React prototype.**
