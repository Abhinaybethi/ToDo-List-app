# TaskFlow — Personal Productivity Workspace

TaskFlow is a premium, offline-first productivity dashboard built with plain **TypeScript**, **HTML5**, and **CSS3**. It combines a clean purple/gold/cream visual identity with practical task management, local persistence, and a focused single-page workspace experience.

## Features

### Core task management
- **Create tasks** with a task name and due date in an accessible modal.
- **Edit tasks** using the same modal (no duplicate task creation).
- **Complete / reopen tasks** with checkboxes.
- **Delete tasks** with a confirmation dialog that shows the task name.
- **Persistent storage** using `localStorage` (`taskflow.tasks.v1`) with automatic restore on reload.
- **Safe persistence behavior**: success feedback is shown only after a successful save; failed saves show an error and keep state consistent.

### Premium workspace UI
- **Purple/gold/cream design system** using centralized CSS custom properties.
- **Fixed desktop sidebar** with branded TaskFlow logo, workspace navigation, and theme toggle.
- **Responsive mobile drawer** navigation (opens/closes cleanly and closes after navigation).
- **Clickable dashboard stat cards** (Total, Completed, Pending, Overdue) that navigate to the matching view.
- **Completion progress panel** with percentage and contextual status message.
- **Light/Dark mode** redesigned with the same brand identity and persisted in `localStorage` (`taskflow.theme.v1`).

### Dedicated center-workspace navigation
- **Overview**: shows stats, progress, and task management.
- **All Tasks**: shows all tasks in the main workspace (stats/progress hidden).
- **Pending**: shows incomplete tasks, including overdue tasks (stats/progress hidden).
- **Completed**: shows completed tasks only (stats/progress hidden).
- **Overdue**: shows incomplete tasks with a due date before the current local date (stats/progress hidden).

Every navigation action updates the heading/subtitle, active sidebar state, visible task list, and counters without a page reload. Sidebar view changes reset stale search filters.

### Search, sorting, and empty states
- **Real-time search** by task name (case-insensitive).
- **Clear-search button** for quick reset.
- **Sorting** by due date, creation date, and task name.
- **Live results count** showing matching task count within the selected view.
- **Meaningful empty states**:
  - All Tasks: *No tasks yet. Create your first task.*
  - Pending: *You're all caught up.*
  - Completed: *No completed tasks yet.*
  - Overdue: *No overdue tasks. You're on track.*
  - Search: *No matching tasks found.*

## Technology stack

- **TypeScript** (strict mode, compiled with `tsc`)
- **HTML5** (semantic structure + accessible labels/ARIA)
- **CSS3** (custom properties, responsive layout, reduced-motion support)
- **localStorage** (no backend/database)
- **Node.js built-in test runner** (`node --test`) for focused logic tests
- **http-server** (dev dependency) for local static serving

No frontend frameworks. No runtime UI dependencies.

## Project architecture

```text
.
├── index.html
├── css/
│   └── styles.css
├── src/
│   ├── app.ts                  # App bootstrap, state orchestration, DOM wiring
│   ├── types/
│   │   └── task.ts             # Task model, enums, shared types
│   ├── services/
│   │   ├── task.service.ts     # Task business logic, validation, filtering/sorting/stats
│   │   └── storage.service.ts  # localStorage persistence + safe recovery
│   ├── components/
│   │   ├── task-list.ts        # Task table/cards rendering + event delegation
│   │   ├── task-form.ts        # Create/edit modal, validation UI, focus management
│   │   └── dashboard.ts        # Stats + progress rendering
│   └── utils/
│       └── date.utils.ts       # Local date parsing/formatting/overdue logic
├── dist/                       # Compiled JavaScript (generated)
├── tests/
│   └── taskflow.test.mjs       # Focused Node tests (compiled output)
├── package.json
├── tsconfig.json
└── README.md
```

### Design notes
- **Single source of truth**: task state lives in `TaskService`; UI renders from state.
- **Separation of concerns**: storage, business logic, and DOM rendering are split into modules.
- **Safe rendering**: user-provided task names are rendered with `textContent`.
- **Defensive persistence**: storage validation prevents silent overwrite of corrupted data.
- **Local-date overdue logic**: overdue uses the user's local calendar date; completed tasks are never overdue.

## Installation

### Prerequisites
- Node.js (includes npm)

### Install dependencies
```bash
npm install
```

## Build and run

### Build TypeScript
```bash
npm run build
```

### Run locally (build + serve)
```bash
npm run dev
```

This serves the app locally (typically `http://127.0.0.1:4173`).

### Serve only (after build)
```bash
npm run serve
```

## Testing

Run the focused test suite:

```bash
npm test
```

The test script compiles TypeScript and runs Node's built-in test runner against the compiled service/utility logic.

### Focused scenarios covered
1. Adding a valid task
2. Rejecting an empty task name
3. Rejecting an invalid due date
4. Marking a task as completed
5. Changing a completed task back to pending
6. Deleting a task
7. Editing an existing task
8. Restoring tasks from localStorage
9. Handling corrupted storage data safely
10. Correct overdue classification and dashboard statistics

## Manual verification checklist

- Create, edit, complete, and delete tasks
- Confirm all 5 sidebar views (Overview, All Tasks, Pending, Completed, Overdue)
- Confirm clickable stat cards navigate to matching views
- Confirm search, clear-search, and sorting within the active view
- Reload the page and confirm tasks persist
- Toggle theme, reload, and confirm theme persists
- Resize to mobile/tablet/laptop/desktop widths and confirm no horizontal overflow
- Confirm keyboard navigation (Tab/Shift+Tab), Escape closes modals, and visible focus states

## localStorage keys

- **Tasks:** `taskflow.tasks.v1`
- **Theme:** `taskflow.theme.v1`

## Notes

- The app runs fully offline after dependencies are installed.
- No API keys or paid services are required.
- `dist/` is generated during build (`npm run build`).
