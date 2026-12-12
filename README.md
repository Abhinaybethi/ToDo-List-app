# TaskFlow — Personal Productivity Workspace

TaskFlow is a clean, lightweight, offline-first productivity dashboard built with plain **TypeScript**, **HTML5**, and **CSS3**. It uses a minimalist white/green interface inspired by modern note-taking apps, with practical task management and local persistence.

## Features

### Core task management
- **Create tasks** with a task name and due date in an accessible modal.
- **Edit tasks** using the same modal (no duplicate task creation).
- **Complete / reopen tasks** with circular checkboxes.
- **Delete tasks** with a confirmation dialog that shows the task name.
- **Persistent storage** using `localStorage` (`taskflow.tasks.v1`) with automatic restore on reload.
- **Safe persistence behavior**: success feedback is shown only after a successful save; failed saves show an error and keep state consistent.

### Minimalist workspace UI
- **Green/white design system** using centralized CSS custom properties.
- **Light-gray sidebar** with TaskFlow logo, workspace navigation, live counters, and theme toggle.
- **Responsive mobile drawer** navigation (closes after navigation).
- **Clickable overview stat cards** (Total, Completed, Pending, Overdue) that navigate to the matching view.
- **Minimal green completion progress bar** with contextual status message.
- **Light/Dark mode** (light default for new users, saved preference preserved) using `localStorage` (`taskflow.theme.v1`).

### Dedicated center-workspace navigation
- **Overview**: shows stats, progress, and task management.
- **All Tasks**: shows all tasks (stats/progress hidden).
- **Pending**: shows incomplete tasks, including overdue tasks (stats/progress hidden).
- **Completed**: shows completed tasks only (stats/progress hidden).
- **Overdue**: shows incomplete tasks past their local due date (stats/progress hidden).

Navigation updates heading/subtitle, active nav item, visible list, and counters immediately without reload. Sidebar view changes reset stale search filters.

### Search, sorting, and empty states
- **Real-time search** by task name (case-insensitive) with clear-search action.
- **Sorting** by due date, creation date, and task name.
- **Live results count** within the selected view.
- **Contextual empty states** for no tasks, all caught up, no completed tasks, no overdue tasks, and no matching search results.

## Technology stack

- **TypeScript** (strict mode, compiled with `tsc`)
- **HTML5** (semantic structure + accessible labels/ARIA)
- **CSS3** (custom properties, responsive layout, reduced-motion support)
- **localStorage** (no backend/database)
- **Node.js built-in test runner** (`node --test`) for focused logic tests

No frontend frameworks. No runtime UI dependencies.

## Project structure

```text
.
├── index.html
├── css/styles.css
├── src/
│   ├── app.ts
│   ├── types/task.ts
│   ├── services/task.service.ts
│   ├── services/storage.service.ts
│   ├── components/task-list.ts
│   ├── components/task-form.ts
│   ├── components/dashboard.ts
│   └── utils/date.utils.ts
├── tests/taskflow.test.mjs
├── package.json
└── tsconfig.json
```

## Run locally

```bash
npm install
npm run build
npm run dev
```

The app is served locally (typically `http://127.0.0.1:4173`).

## Test

```bash
npm test
```

## localStorage keys

- **Tasks:** `taskflow.tasks.v1`
- **Theme:** `taskflow.theme.v1`

## Notes

- Overdue is based on the user's local calendar date; completed tasks are never overdue.
- The app works fully offline after dependencies are installed.
- `dist/` is generated during build (`npm run build`).
