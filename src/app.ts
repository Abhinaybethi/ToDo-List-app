import { DashboardComponent } from './components/dashboard.js';
import { TaskFormComponent } from './components/task-form.js';
import { TaskListComponent } from './components/task-list.js';
import { StorageService } from './services/storage.service.js';
import { TaskService } from './services/task.service.js';
import type { ToastTone } from './types/task.js';
import { SortOption, TaskFilter } from './types/task.js';
import { formatLongDate, getTodayLocalDateString } from './utils/date.utils.js';

interface AppState {
  filter: TaskFilter;
  sort: SortOption;
  search: string;
  activeNav: string;
  pendingDeleteTaskId: string | null;
  storageCorrupted: boolean;
}

class ToastManager {
  private readonly region: HTMLElement;
  private readonly timers = new Map<string, number>();

  public constructor(region: HTMLElement) {
    this.region = region;
  }

  public show(message: string, tone: ToastTone = 'info'): void {
    const id = `toast_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const toast = document.createElement('div');
    toast.className = `toast toast-${tone}`;
    toast.dataset.toastId = id;
    toast.setAttribute('role', tone === 'error' ? 'alert' : 'status');

    const icon = document.createElement('div');
    icon.className = 'toast-icon';
    icon.appendChild(this.createIcon(tone));

    const text = document.createElement('p');
    text.className = 'toast-message';
    text.textContent = message;

    toast.append(icon, text);
    this.region.appendChild(toast);

    const timeout = window.setTimeout(() => this.dismiss(id), 3200);
    this.timers.set(id, timeout);
  }

  private dismiss(id: string): void {
    const existingTimer = this.timers.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      this.timers.delete(id);
    }
    const el = this.region.querySelector<HTMLElement>(`[data-toast-id="${id}"]`);
    if (!el) return;
    el.classList.add('is-leaving');
    window.setTimeout(() => {
      el.remove();
    }, 170);
  }

  private createIcon(tone: ToastTone): SVGSVGElement {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('stroke', 'currentColor');
    path2.setAttribute('stroke-width', '1.8');
    path2.setAttribute('stroke-linecap', 'round');
    path2.setAttribute('stroke-linejoin', 'round');

    if (tone === 'success') {
      path.setAttribute('d', 'M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z');
      path2.setAttribute('d', 'M8.5 12.3L10.7 14.5L15.5 9.5');
      svg.append(path, path2);
    } else if (tone === 'error') {
      path.setAttribute('d', 'M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z');
      path2.setAttribute('d', 'M9 9L15 15M15 9L9 15');
      svg.append(path, path2);
    } else {
      path.setAttribute('d', 'M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z');
      path2.setAttribute('d', 'M12 7V12L14.5 14.5');
      svg.append(path, path2);
    }

    return svg;
  }
}

class TaskFlowApp {
  private readonly storage = new StorageService();
  private readonly taskService = new TaskService();
  private readonly toasts: ToastManager;

  private readonly state: AppState = {
    filter: TaskFilter.All,
    sort: SortOption.DueDateAsc,
    search: '',
    activeNav: 'overview',
    pendingDeleteTaskId: null,
    storageCorrupted: false
  };

  // Elements
  private readonly sidebar = this.getElement<HTMLElement>('sidebar');
  private readonly sidebarOverlay = this.getElement<HTMLElement>('sidebar-overlay');
  private readonly mobileMenuBtn = this.getElement<HTMLButtonElement>('mobile-menu-btn');
  private readonly sidebarCloseBtn = this.getElement<HTMLButtonElement>('sidebar-close-btn');
  private readonly navButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.nav-item[data-filter]'));
  private readonly mainContent = this.getElement<HTMLElement>('main-content');
  private readonly pageTitle = this.getElement<HTMLElement>('page-title');
  private readonly pageSubtitle = this.getElement<HTMLElement>('page-subtitle');
  private readonly statsSection = this.getElement<HTMLElement>('stats-section');
  private readonly progressSection = this.getElement<HTMLElement>('progress-section');
  private readonly tasksHeading = this.getElement<HTMLElement>('tasks-heading');
  private readonly tasksSubtitle = this.getElement<HTMLElement>('tasks-subtitle');

  private readonly newTaskBtn = this.getElement<HTMLButtonElement>('new-task-btn');
  private readonly searchInput = this.getElement<HTMLInputElement>('task-search');
  private readonly searchClearBtn = this.getElement<HTMLButtonElement>('search-clear-btn');
  private readonly filterSelect = this.getElement<HTMLSelectElement>('filter-select');
  private readonly sortSelect = this.getElement<HTMLSelectElement>('sort-select');
  private readonly currentDateText = this.getElement<HTMLElement>('current-date-text');

  private readonly activeFilterChip = this.getElement<HTMLElement>('active-filter-chip');
  private readonly activeSearchChip = this.getElement<HTMLElement>('active-search-chip');

  private readonly storageNotice = this.getElement<HTMLElement>('storage-notice');
  private readonly storageNoticeMessage = this.getElement<HTMLElement>('storage-notice-message');
  private readonly storageResetBtn = this.getElement<HTMLButtonElement>('storage-reset-btn');
  private readonly storageNoticeDismiss = this.getElement<HTMLButtonElement>('storage-notice-dismiss');

  private readonly themeToggle = this.getElement<HTMLButtonElement>('theme-toggle');
  private readonly themeToggleLabel = this.getElement<HTMLElement>('theme-toggle-label');
  private readonly themeToggleIcon = this.getElement<HTMLElement>('theme-toggle-icon');

  // Confirm modal
  private readonly confirmModal = this.getElement<HTMLElement>('confirm-modal');
  private readonly confirmBackdrop = this.getElement<HTMLElement>('confirm-modal-backdrop');
  private readonly confirmCancelBtn = this.getElement<HTMLButtonElement>('confirm-cancel-btn');
  private readonly confirmOkBtn = this.getElement<HTMLButtonElement>('confirm-ok-btn');
  private readonly confirmMessage = this.getElement<HTMLElement>('confirm-modal-message');
  private readonly confirmTaskPreview = this.getElement<HTMLElement>('confirm-task-preview');
  private readonly confirmTaskName = this.getElement<HTMLElement>('confirm-task-name');
  private confirmLastFocus: HTMLElement | null = null;

  private readonly dashboard: DashboardComponent;
  private readonly taskForm: TaskFormComponent;
  private readonly taskList: TaskListComponent;

  public constructor() {
    this.toasts = new ToastManager(this.getElement<HTMLElement>('toast-region'));

    this.dashboard = new DashboardComponent({
      statTotal: this.getElement<HTMLElement>('stat-total'),
      statCompleted: this.getElement<HTMLElement>('stat-completed'),
      statPending: this.getElement<HTMLElement>('stat-pending'),
      statOverdue: this.getElement<HTMLElement>('stat-overdue'),
      progressSummary: this.getElement<HTMLElement>('progress-summary'),
      progressPercent: this.getElement<HTMLElement>('progress-percent'),
      progressBar: this.getElement<HTMLElement>('progress-bar'),
      progressTrack: this.getElement<HTMLElement>('progress-track'),
      progressNote: this.getElement<HTMLElement>('progress-note')
    });

    this.taskForm = new TaskFormComponent(
      {
        modal: this.getElement<HTMLElement>('task-modal'),
        backdrop: this.getElement<HTMLElement>('task-modal-backdrop'),
        closeBtn: this.getElement<HTMLButtonElement>('task-modal-close'),
        cancelBtn: this.getElement<HTMLButtonElement>('task-cancel-btn'),
        form: this.getElement<HTMLFormElement>('task-form'),
        idInput: this.getElement<HTMLInputElement>('task-id'),
        nameInput: this.getElement<HTMLInputElement>('task-name'),
        dueDateInput: this.getElement<HTMLInputElement>('task-due-date'),
        nameError: this.getElement<HTMLElement>('task-name-error'),
        dueDateError: this.getElement<HTMLElement>('task-due-date-error'),
        formFeedback: this.getElement<HTMLElement>('task-form-feedback'),
        title: this.getElement<HTMLElement>('task-modal-title'),
        subtitle: this.getElement<HTMLElement>('task-modal-subtitle'),
        eyebrow: this.getElement<HTMLElement>('task-modal-eyebrow'),
        submitLabel: this.getElement<HTMLElement>('task-submit-btn-label'),
        nameCount: this.getElement<HTMLElement>('task-name-count')
      },
      {
        onSubmit: (draft, editingId) => this.handleTaskFormSubmit(draft, editingId),
        onSuccess: (result, mode) => {
          if (result.task) {
            this.toasts.show(mode === 'create' ? 'Task created successfully.' : 'Task updated successfully.', 'success');
          }
          this.render();
        }
      }
    );

    this.taskList = new TaskListComponent(
      {
        listContainer: this.getElement<HTMLElement>('task-list'),
        emptyState: this.getElement<HTMLElement>('empty-state'),
        emptyTitle: this.getElement<HTMLElement>('empty-state-title'),
        emptyMessage: this.getElement<HTMLElement>('empty-state-message'),
        emptyCreateBtn: this.getElement<HTMLButtonElement>('empty-create-btn'),
        resultsPill: this.getElement<HTMLElement>('results-pill')
      },
      {
        onToggle: (taskId) => this.handleToggle(taskId),
        onEdit: (taskId) => this.handleEdit(taskId),
        onDelete: (taskId) => this.handleDeleteRequest(taskId),
        onEmptyCreate: () => this.taskForm.openCreate(getTodayLocalDateString())
      }
    );

    this.taskForm = new TaskFormComponent(
      {
        modal: this.getElement<HTMLElement>('task-modal'),
        backdrop: this.getElement<HTMLElement>('task-modal-backdrop'),
        closeBtn: this.getElement<HTMLButtonElement>('task-modal-close'),
        cancelBtn: this.getElement<HTMLButtonElement>('task-cancel-btn'),
        form: this.getElement<HTMLFormElement>('task-form'),
        idInput: this.getElement<HTMLInputElement>('task-id'),
        nameInput: this.getElement<HTMLInputElement>('task-name'),
        dueDateInput: this.getElement<HTMLInputElement>('task-due-date'),
        nameError: this.getElement<HTMLElement>('task-name-error'),
        dueDateError: this.getElement<HTMLElement>('task-due-date-error'),
        formFeedback: this.getElement<HTMLElement>('task-form-feedback'),
        title: this.getElement<HTMLElement>('task-modal-title'),
        subtitle: this.getElement<HTMLElement>('task-modal-subtitle'),
        eyebrow: this.getElement<HTMLElement>('task-modal-eyebrow'),
        submitLabel: this.getElement<HTMLElement>('task-submit-btn-label'),
        nameCount: this.getElement<HTMLElement>('task-name-count')
      },
      {
        onSubmit: (draft, editingId) => this.handleTaskFormSubmit(draft, editingId),
        onSuccess: (result, mode) => {
          if (result.task) {
            this.toasts.show(mode === 'create' ? 'Task created successfully.' : 'Task updated successfully.', 'success');
          }
          this.render();
        }
      }
    );

  }

  public init(): void {
    this.applyInitialTheme();
    this.setCurrentDate();
    this.loadTasks();
    this.bindEvents();
    this.syncControlsToState();
    this.render();

    // Refresh date at next local midnight-ish while app stays open.
    this.scheduleDateRefresh();
  }

  private loadTasks(): void {
    const result = this.storage.loadTasks();
    this.taskService.setTasks(result.tasks);
    this.state.storageCorrupted = result.recovered;

    if (result.notice) {
      this.showStorageNotice(result.notice, result.recovered);
    }
  }

  private bindEvents(): void {
    this.newTaskBtn.addEventListener('click', () => {
      this.taskForm.openCreate(getTodayLocalDateString());
    });

    this.searchInput.addEventListener('input', () => {
      this.state.search = this.searchInput.value;
      this.syncSearchClearButton();
      this.render();
    });

    this.searchClearBtn.addEventListener('click', () => {
      this.state.search = '';
      this.searchInput.value = '';
      this.syncSearchClearButton();
      this.render();
      this.searchInput.focus();
    });

    this.filterSelect.addEventListener('change', () => {
      const value = this.parseFilter(this.filterSelect.value);
      this.setFilter(value, this.findNavForFilter(value), { resetSearch: true });
    });

    this.sortSelect.addEventListener('change', () => {
      this.state.sort = this.parseSort(this.sortSelect.value);
      this.render();
    });

    for (const btn of this.navButtons) {
      btn.addEventListener('click', () => {
        const filter = this.parseFilter(btn.dataset.filter ?? 'all');
        const nav = btn.dataset.nav ?? filter;
        this.setFilter(filter, nav, { resetSearch: true });
        this.closeSidebar();
      });
    }

    const statCards = Array.from(document.querySelectorAll<HTMLButtonElement>('.stat-card-button[data-filter]'));
    for (const card of statCards) {
      card.addEventListener('click', () => {
        const filter = this.parseFilter(card.dataset.filter ?? 'all');
        const nav = card.dataset.nav ?? filter;
        this.setFilter(filter, nav, { resetSearch: true });
      });
    }

    this.mobileMenuBtn.addEventListener('click', () => this.openSidebar());
    this.sidebarCloseBtn.addEventListener('click', () => this.closeSidebar());
    this.sidebarOverlay.addEventListener('click', () => this.closeSidebar());

    window.addEventListener('resize', () => {
      if (window.innerWidth > 860) {
        this.closeSidebar(false);
      }
    });

    this.themeToggle.addEventListener('click', () => this.toggleTheme());

    this.storageNoticeDismiss.addEventListener('click', () => {
      this.storageNotice.hidden = true;
    });

    this.storageResetBtn.addEventListener('click', () => {
      this.handleStorageReset();
    });

    // Confirm modal
    this.confirmCancelBtn.addEventListener('click', () => this.closeConfirm());
    this.confirmBackdrop.addEventListener('click', () => this.closeConfirm());
    this.confirmOkBtn.addEventListener('click', () => this.confirmDelete());
    document.addEventListener('keydown', (event: KeyboardEvent) => {
      if (!this.isConfirmOpen()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        this.closeConfirm();
      }
      if (event.key === 'Tab') {
        this.trapFocusInContainer(event, this.confirmModal);
      }
    });
  }

  private render(): void {
    const today = getTodayLocalDateString();
    const stats = this.taskService.getStats(today);
    this.dashboard.render(stats);

    const visibleTasks = this.taskService.queryTasks({
      filter: this.state.filter,
      search: this.state.search,
      sort: this.state.sort,
      today
    });

    this.taskList.render(visibleTasks, {
      filter: this.state.filter,
      search: this.state.search,
      totalCount: stats.total
    });

    this.updateNavCounts(stats.total, stats.completed, stats.pending, stats.overdue);
    this.updateActiveFilterChips();
    this.syncActiveNav();
    this.syncMainView();
  }

  private handleTaskFormSubmit(draft: { name: string; dueDate: string }, editingId: string | null) {
    if (this.state.storageCorrupted) {
      // Block writes while corrupted storage is unresolved to avoid overwriting bad data.
      return {
        ok: false,
        task: null,
        errors: {
          name: null,
          dueDate: null,
          form: 'Stored data appears corrupted. Reset stored data from the notice above before adding or editing tasks.'
        }
      };
    }

    const result = editingId
      ? this.taskService.updateTask(editingId, draft)
      : this.taskService.addTask(draft);

    if (!result.ok) {
      return result;
    }

    const save = this.storage.saveTasks(this.taskService.getTasks());
    if (!save.ok) {
      // Roll back in-memory change to keep state consistent with persisted state.
      this.rollbackAfterFailedSave();
      return {
        ok: false,
        task: null,
        errors: {
          name: null,
          dueDate: null,
          form: save.message ?? 'Could not save the task.'
        }
      };
    }

    return result;
  }

  private rollbackAfterFailedSave(): void {
    const reload = this.storage.loadTasks();
    if (!reload.recovered && reload.notice === null) {
      // Storage is readable; restore in-memory state from it.
      this.taskService.setTasks(reload.tasks);
    } else {
      // If we cannot confidently reload, keep the last known in-memory state by reloading anyway.
      // This case is rare (e.g., storage became unavailable).
      this.taskService.setTasks(reload.tasks);
      if (reload.notice) {
        this.showStorageNotice(reload.notice, reload.recovered);
      }
    }
    this.render();
  }

  private handleToggle(taskId: string): void {
    if (this.state.storageCorrupted) {
      this.toasts.show('Reset corrupted storage before making changes.', 'error');
      return;
    }

    const before = this.taskService.getTasks();
    const result = this.taskService.toggleTask(taskId);
    if (!result.ok || !result.task) {
      this.toasts.show(result.errors.form ?? 'Unable to update the task.', 'error');
      return;
    }

    const save = this.storage.saveTasks(this.taskService.getTasks());
    if (!save.ok) {
      this.taskService.setTasks(before);
      this.render();
      this.toasts.show(save.message ?? 'Could not save the change.', 'error');
      return;
    }

    this.render();
    this.toasts.show(result.task.completed ? 'Task marked as completed.' : 'Task marked as pending.', 'success');
  }

  private handleEdit(taskId: string): void {
    const task = this.taskService.getTaskById(taskId);
    if (!task) {
      this.toasts.show('That task could not be found.', 'error');
      this.render();
      return;
    }
    this.taskForm.openEdit(task);
  }

  private handleDeleteRequest(taskId: string): void {
    const task = this.taskService.getTaskById(taskId);
    if (!task) {
      this.toasts.show('That task could not be found.', 'error');
      this.render();
      return;
    }

    this.state.pendingDeleteTaskId = taskId;
    this.confirmMessage.textContent = 'Are you sure you want to delete this task? This action cannot be undone.';
    this.confirmTaskName.textContent = task.name;
    this.confirmTaskPreview.hidden = false;
    this.openConfirm();
  }

  private confirmDelete(): void {
    const taskId = this.state.pendingDeleteTaskId;
    if (!taskId) {
      this.closeConfirm();
      return;
    }

    if (this.state.storageCorrupted) {
      this.closeConfirm();
      this.toasts.show('Reset corrupted storage before making changes.', 'error');
      return;
    }

    const before = this.taskService.getTasks();
    const result = this.taskService.deleteTask(taskId);
    if (!result.ok) {
      this.closeConfirm();
      this.toasts.show(result.errors.form ?? 'Unable to delete the task.', 'error');
      return;
    }

    const save = this.storage.saveTasks(this.taskService.getTasks());
    if (!save.ok) {
      this.taskService.setTasks(before);
      this.closeConfirm();
      this.render();
      this.toasts.show(save.message ?? 'Could not save the change.', 'error');
      return;
    }

    this.closeConfirm();
    this.render();
    this.toasts.show('Task deleted.', 'success');
  }

  private openConfirm(): void {
    this.confirmLastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.confirmModal.classList.add('is-open');
    this.confirmModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    window.requestAnimationFrame(() => {
      this.confirmCancelBtn.focus();
    });
  }

  private closeConfirm(): void {
    if (!this.isConfirmOpen()) return;
    this.confirmModal.classList.remove('is-open');
    this.confirmModal.setAttribute('aria-hidden', 'true');
    if (!this.taskForm.isModalOpen()) {
      document.body.classList.remove('modal-open');
    }
    this.state.pendingDeleteTaskId = null;
    const target = this.confirmLastFocus;
    this.confirmLastFocus = null;
    if (target) {
      window.setTimeout(() => target.focus(), 0);
    }
  }

  private isConfirmOpen(): boolean {
    return this.confirmModal.classList.contains('is-open');
  }

  private setFilter(filter: TaskFilter, activeNav: string, options?: { resetSearch?: boolean }): void {
    this.state.filter = filter;
    this.state.activeNav = activeNav;
    if (options?.resetSearch) {
      this.state.search = '';
      this.searchInput.value = '';
      this.syncSearchClearButton();
    }
    this.filterSelect.value = filter;
    this.syncActiveNav();
    this.render();
    // Keyboard and screen-reader users land directly in the updated center view.
    this.mainContent.focus({ preventScroll: true });
    this.mainContent.scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  private syncSearchClearButton(): void {
    this.searchClearBtn.hidden = this.searchInput.value.trim().length === 0;
  }

  private syncMainView(): void {
    const view = this.state.activeNav;
    const titles: Record<string, { title: string; subtitle: string; tasksHeading: string; tasksSubtitle: string }> = {
      overview: { title: 'My Dashboard', subtitle: 'Plan clearly, focus deeply, and finish what matters.', tasksHeading: 'Your tasks', tasksSubtitle: 'Stay on top of what needs to get done.' },
      'all-tasks': { title: 'All Tasks', subtitle: 'Everything on your list, organized in one place.', tasksHeading: 'All Tasks', tasksSubtitle: 'View and manage every task.' },
      pending: { title: 'Pending Tasks', subtitle: 'Focus on what still needs to be done.', tasksHeading: 'Pending Tasks', tasksSubtitle: 'Incomplete tasks, including overdue items.' },
      completed: { title: 'Completed Tasks', subtitle: 'See what you have accomplished.', tasksHeading: 'Completed Tasks', tasksSubtitle: 'Tasks you have finished.' },
      overdue: { title: 'Overdue Tasks', subtitle: 'Give past-due tasks your attention.', tasksHeading: 'Overdue Tasks', tasksSubtitle: 'Incomplete tasks with a due date before today.' }
    };
    const fallback = titles['overview'];
    const selected = titles[view] ?? fallback;
    if (!selected) {
      return;
    }
    this.pageTitle.textContent = selected.title;
    this.pageSubtitle.textContent = selected.subtitle;
    this.tasksHeading.textContent = selected.tasksHeading;
    this.tasksSubtitle.textContent = selected.tasksSubtitle;
    const isOverview = view === 'overview';
    this.statsSection.hidden = !isOverview;
    this.progressSection.hidden = !isOverview;
  }

  private syncActiveNav(): void {
    for (const btn of this.navButtons) {
      const nav = btn.dataset.nav ?? '';
      const isActive = nav === this.state.activeNav;
      btn.classList.toggle('is-active', isActive);
      if (isActive) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    }
  }

  private findNavForFilter(filter: TaskFilter): string {
    // Prefer keeping overview/all-tasks distinction if already matching, else pick first.
    if (filter === TaskFilter.All) {
      return 'all-tasks';
    }
    return filter;
  }

  private updateNavCounts(total: number, completed: number, pending: number, overdue: number): void {
    this.setText('nav-count-all', String(total));
    this.setText('nav-count-all-tasks', String(total));
    this.setText('nav-count-pending', String(pending));
    this.setText('nav-count-completed', String(completed));
    this.setText('nav-count-overdue', String(overdue));
  }

  private updateActiveFilterChips(): void {
    const labels: Record<TaskFilter, string> = {
      [TaskFilter.All]: 'All tasks',
      [TaskFilter.Pending]: 'Pending',
      [TaskFilter.Completed]: 'Completed',
      [TaskFilter.Overdue]: 'Overdue'
    };
    this.activeFilterChip.textContent = labels[this.state.filter];

    const search = this.state.search.trim();
    if (search.length > 0) {
      this.activeSearchChip.hidden = false;
      this.activeSearchChip.textContent = `Search: "${search}"`;
    } else {
      this.activeSearchChip.hidden = true;
      this.activeSearchChip.textContent = '';
    }
  }

  private syncControlsToState(): void {
    this.filterSelect.value = this.state.filter;
    this.sortSelect.value = this.state.sort;
    this.searchInput.value = this.state.search;
    this.syncSearchClearButton();
  }

  private parseFilter(value: string): TaskFilter {
    switch (value) {
      case TaskFilter.Pending:
        return TaskFilter.Pending;
      case TaskFilter.Completed:
        return TaskFilter.Completed;
      case TaskFilter.Overdue:
        return TaskFilter.Overdue;
      case TaskFilter.All:
      default:
        return TaskFilter.All;
    }
  }

  private parseSort(value: string): SortOption {
    const allowed: SortOption[] = [
      SortOption.DueDateAsc,
      SortOption.DueDateDesc,
      SortOption.CreatedNewest,
      SortOption.CreatedOldest,
      SortOption.NameAsc,
      SortOption.NameDesc
    ];
    const match = allowed.find((option) => option === value);
    return match ?? SortOption.DueDateAsc;
  }

  private showStorageNotice(message: string, corrupted: boolean): void {
    this.storageNoticeMessage.textContent = message;
    this.storageNotice.hidden = false;
    this.storageResetBtn.hidden = !corrupted;
  }

  private handleStorageReset(): void {
    const confirmed = window.confirm(
      'Reset stored TaskFlow data? This will replace the corrupted saved data with a fresh empty task list. This cannot be undone.'
    );
    if (!confirmed) {
      return;
    }

    const result = this.storage.resetTasks();
    if (!result.ok) {
      this.toasts.show(result.message ?? 'Could not reset stored data.', 'error');
      return;
    }

    this.taskService.setTasks([]);
    this.state.storageCorrupted = false;
    this.storageNotice.hidden = true;
    this.storageResetBtn.hidden = true;
    this.render();
    this.toasts.show('Stored data was reset. You can start fresh.', 'success');
  }

  /* Theme */
  private applyInitialTheme(): void {
    const stored = this.storage.loadTheme();
    // Default to light mode for new users; preserve saved theme preference.
    const theme = stored ?? 'light';
    this.applyTheme(theme, false);
  }

  private toggleTheme(): void {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    this.applyTheme(next, true);
  }

  private applyTheme(theme: 'light' | 'dark', persist: boolean): void {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    this.themeToggle.setAttribute('aria-pressed', String(isDark));
    this.themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    this.themeToggleLabel.textContent = isDark ? 'Light mode' : 'Dark mode';
    this.themeToggleIcon.replaceChildren(this.createThemeIcon(isDark));

    if (persist) {
      this.storage.saveTheme(theme);
    }
  }

  private createThemeIcon(isDark: boolean): SVGSVGElement {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.7');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    if (isDark) {
      // Sun icon (to indicate switching to light)
      path.setAttribute('d', 'M12 3V2M12 22V21M4.22 4.22L3.51 3.51M20.49 20.49L19.78 19.78M3 12H2M22 12H21M4.22 19.78L3.51 20.49M20.49 3.51L19.78 4.22M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z');
    } else {
      // Moon icon
      path.setAttribute('d', 'M21 14.5C19.8 15 18.5 15.3 17.1 15.3C12.2 15.3 8.2 11.3 8.2 6.4C8.2 5.2 8.4 4.1 8.8 3C5.8 4.2 3.7 7.2 3.7 10.7C3.7 15.4 7.5 19.2 12.2 19.2C16 19.2 19.2 16.7 20.9 13.2');
    }
    svg.appendChild(path);
    return svg;
  }

  /* Sidebar mobile */
  private openSidebar(): void {
    this.sidebar.classList.add('is-open');
    this.sidebarOverlay.classList.add('is-visible');
    this.mobileMenuBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('sidebar-open');
  }

  private closeSidebar(restoreFocus: boolean = false): void {
    this.sidebar.classList.remove('is-open');
    this.sidebarOverlay.classList.remove('is-visible');
    this.mobileMenuBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('sidebar-open');
    if (restoreFocus) {
      this.mobileMenuBtn.focus();
    }
  }

  /* Date */
  private setCurrentDate(): void {
    this.currentDateText.textContent = formatLongDate(new Date());
  }

  private scheduleDateRefresh(): void {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    const ms = Math.max(60_000, nextMidnight.getTime() - now.getTime());
    window.setTimeout(() => {
      this.setCurrentDate();
      this.render();
      this.scheduleDateRefresh();
    }, ms);
  }

  /* Utilities */
  private trapFocusInContainer(event: KeyboardEvent, container: HTMLElement): void {
    const selector = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[href]',
      '[tabindex]:not([tabindex="-1"])'
    ].join(',');
    const focusable = Array.from(container.querySelectorAll<HTMLElement>(selector)).filter((el) => {
      return !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null;
    });
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (!first || !last) return;
    if (event.shiftKey) {
      if (active === first || active === container) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private getElement<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) {
      throw new Error(`TaskFlow failed to initialize: required element #${id} was not found.`);
    }
    return el as T;
  }

  private setText(id: string, value: string): void {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = value;
    }
  }
}

function bootstrap(): void {
  const app = new TaskFlowApp();
  app.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
