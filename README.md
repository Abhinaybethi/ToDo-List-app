# TaskFlow — Personal Productivity Workspace

TaskFlow is a professional-grade, offline-first to-do dashboard built with plain **TypeScript**, **HTML5**, and **CSS3**. It is designed as a clean, modern productivity workspace (not a demo-only checklist) with strong typing, local persistence, accessible interactions, and a polished SaaS-style UI.

> **UI note:** The app includes a responsive sidebar dashboard, statistics cards, progress tracking, task modal, filters/search/sort controls, toasts, and light/dark mode. Run it locally with the commands below to view the full interface.

## Features

### Core task management
- **Add tasks** with a task name and due date (modal form).
- **Edit tasks** using the same accessible modal.
- **Mark tasks complete/pending** with a checkbox.
- **Delete tasks** with a confirmation dialog (prevents accidental deletion).
- **Persistent storage** using `localStorage` (`taskflow.tasks.v1`).
- **Automatic restore** of saved tasks on refresh/reopen.

### Productivity dashboard
- **Real-time statistics**: Total, Completed, Pending, Overdue.
- **Completion progress** bar with percentage and contextual message.
- **Overdue logic** based on the user's **local calendar date** (not UTC).
- Completed tasks are **never** counted as overdue.
- Pending count includes all incomplete tasks (including overdue) and the UI labels this clearly.

### Organization and usability
- **Real-time search** by task name.
- **Filters**: All, Pending, Completed, Overdue.
- **Sorting**: Due date (soonest/latest), Created (newest/oldest), Name (A–Z/Z–A).
- **Meaningful empty states** for no tasks, no search results, and empty filters.
- **Toast notifications** for success/error feedback.
- **Light/Dark mode** toggle with persistent preference (`taskflow.theme.v1`).
- **Responsive layout**: desktop sidebar dashboard, compact tablet layout, mobile-friendly task cards and collapsible navigation.
- **Keyboard support**: focus-visible styles, modal Escape-to-close, focus trapping in dialogs, and focus restoration.

## Technology stack

- **TypeScript** (strict mode) compiled with `tsc`
- **HTML5** (semantic structure, ARIA labels/attributes)
- **CSS3** (custom design system, responsive layout, reduced-motion support)
- **localStorage** for persistence (no backend/database)
- **Node.js built-in test runner** (`node --test`) for focused logic tests
- **http-server** (dev dependency) for local static serving

No frontend frameworks. No runtime UI dependencies.

## Project architecture

```text
taskflow/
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
├── .gitignore
└── README.md
```

### Design notes
- **Single source of truth**: task state lives in `TaskService`; the UI renders from state.
- **Separation of concerns**: storage, business logic, and DOM rendering are split into dedicated modules.
- **Safe rendering**: user-provided task names are rendered with `textContent` (no unsafe HTML injection).
- **Defensive persistence**: storage loads validate shape/data and do not silently overwrite corrupted data.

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

This serves the app with a local static server and prints a local URL (typically `http://127.0.0.1:4173`).

### Serve only (after build)
```bash
npm run serve
```

### Watch mode (TypeScript compile)
```bash
npm run watch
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

## Manual verification checklist (recommended)

- Add, edit, complete, and delete tasks
- Confirm search, filters, and sorting
- Reload the page and confirm tasks persist
- Toggle theme, reload, and confirm theme persists
- Resize to mobile width and confirm no horizontal overflow
- Confirm keyboard navigation (Tab/Shift+Tab), Escape closes modals
- Check browser console for errors

## localStorage persistence

TaskFlow stores data locally in the browser (no server).

- **Tasks key:** `taskflow.tasks.v1`
- **Theme key:** `taskflow.theme.v1`

### Validation and safety behavior
- On load, stored data is parsed and validated (structure, required fields, date format, duplicate IDs).
- If data is missing, an empty workspace is shown.
- If data is corrupted/invalid:
  - The app **does not silently overwrite** the corrupted payload.
  - A storage notice is shown.
  - A **Reset stored data** recovery action is provided (user-confirmed) to start fresh safely.
- Save operations handle unavailable storage and quota errors with user-visible error feedback.
- The UI does not show a success "saved" message when persistence fails.

## Assignment requirement compliance checklist

- [x] Plain TypeScript + HTML5 + CSS3 (no frontend framework)
- [x] TypeScript compiled with `tsc`
- [x] `localStorage` persistence with automatic restore
- [x] Add task (name + due date)
- [x] Mark complete/pending via checkbox
- [x] Delete tasks
- [x] Strongly typed `Task` interface with required fields
- [x] Unique IDs via `crypto.randomUUID()` (with fallback)
- [x] Strict TypeScript configuration
- [x] Responsive, professional dashboard UI
- [x] Search, filters, sorting, stats, progress bar
- [x] Edit task, confirmation dialog, toasts, empty states
- [x] Light/dark mode with persistence
- [x] Safe date handling (local calendar dates)
- [x] Input validation and safe rendering (`textContent`)
- [x] Focused tests covering required scenarios
- [x] README with setup/run/test documentation

## Notes

- The app runs fully offline after dependencies are installed.
- No API keys or paid services are required.
- The `dist/` folder is generated during build (and can be regenerated with `npm run build`).
