import type { Task } from '../types/task.js';
import { TaskFilter } from '../types/task.js';
import { formatDateForDisplay, getTodayLocalDateString, isOverdue } from '../utils/date.utils.js';

export interface TaskListElements {
  listContainer: HTMLElement;
  emptyState: HTMLElement;
  emptyTitle: HTMLElement;
  emptyMessage: HTMLElement;
  emptyCreateBtn: HTMLButtonElement;
  resultsPill: HTMLElement;
}

export interface TaskListHandlers {
  onToggle: (taskId: string) => void;
  onEdit: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onEmptyCreate: () => void;
}

export interface TaskListViewState {
  filter: TaskFilter;
  search: string;
  totalCount: number;
}

function getStatusLabel(task: Task, today: string): { label: string; tone: 'completed' | 'pending' | 'overdue' } {
  if (task.completed) {
    return { label: 'Completed', tone: 'completed' };
  }
  if (isOverdue(task.dueDate, false, today)) {
    return { label: 'Overdue', tone: 'overdue' };
  }
  return { label: 'Pending', tone: 'pending' };
}

function createSvgIcon(paths: string[], size: number = 16): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.7');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
  }
  return svg;
}

export class TaskListComponent {
  private readonly els: TaskListElements;
  private readonly handlers: TaskListHandlers;

  public constructor(els: TaskListElements, handlers: TaskListHandlers) {
    this.els = els;
    this.handlers = handlers;
    this.bind();
  }

  public render(tasks: Task[], viewState: TaskListViewState): void {
    const today = getTodayLocalDateString();
    this.renderList(tasks, today);
    this.renderEmptyState(tasks.length, viewState);
    this.renderResultsPill(tasks.length, viewState.totalCount, viewState.search, viewState.filter);
  }

  private bind(): void {
    this.els.listContainer.addEventListener('click', (event: MouseEvent) => {
      this.handleActionEvent(event);
    });
    this.els.listContainer.addEventListener('change', (event: Event) => {
      this.handleToggleEvent(event);
    });
    this.els.emptyCreateBtn.addEventListener('click', () => {
      this.handlers.onEmptyCreate();
    });
  }

  private handleActionEvent(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('[data-action][data-task-id]');
    if (!button) return;

    const taskId = button.dataset.taskId;
    const action = button.dataset.action;
    if (!taskId || !action) return;

    if (action === 'edit') {
      this.handlers.onEdit(taskId);
    } else if (action === 'delete') {
      this.handlers.onDelete(taskId);
    }
  }

  private handleToggleEvent(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.dataset.action !== 'toggle') return;
    const taskId = target.dataset.taskId;
    if (!taskId) return;
    this.handlers.onToggle(taskId);
  }

  private renderList(tasks: Task[], today: string): void {
    this.els.listContainer.replaceChildren();

    for (const task of tasks) {
      const row = document.createElement('div');
      row.className = 'task-row' + (task.completed ? ' is-completed' : '');
      row.dataset.taskId = task.id;
      row.setAttribute('role', 'listitem');

      // Checkbox
      const checkWrap = document.createElement('label');
      checkWrap.className = 'task-check-wrap';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'task-checkbox-input';
      checkbox.checked = task.completed;
      checkbox.dataset.action = 'toggle';
      checkbox.dataset.taskId = task.id;
      checkbox.setAttribute('aria-label', `Mark "${task.name}" as ${task.completed ? 'pending' : 'completed'}`);
      const checkVisual = document.createElement('span');
      checkVisual.className = 'task-checkbox-visual';
      checkVisual.setAttribute('aria-hidden', 'true');
      // checkmark icon
      const checkSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      checkSvg.setAttribute('width', '12');
      checkSvg.setAttribute('height', '12');
      checkSvg.setAttribute('viewBox', '0 0 24 24');
      checkSvg.setAttribute('fill', 'none');
      const checkPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      checkPath.setAttribute('d', 'M5 12.5L10 17.5L19 7');
      checkPath.setAttribute('stroke', 'currentColor');
      checkPath.setAttribute('stroke-width', '2.2');
      checkPath.setAttribute('stroke-linecap', 'round');
      checkPath.setAttribute('stroke-linejoin', 'round');
      checkSvg.appendChild(checkPath);
      checkVisual.appendChild(checkSvg);
      checkWrap.append(checkbox, checkVisual);

      // Main content
      const main = document.createElement('div');
      main.className = 'task-main';

      const nameRow = document.createElement('div');
      nameRow.className = 'task-name-row';
      const nameEl = document.createElement('p');
      nameEl.className = 'task-name' + (task.completed ? ' is-completed' : '');
      nameEl.textContent = task.name; // Safe
      nameRow.appendChild(nameEl);
      main.appendChild(nameRow);

      const meta = document.createElement('div');
      meta.className = 'task-meta';

      const due = document.createElement('span');
      const overdue = isOverdue(task.dueDate, task.completed, today);
      due.className = 'task-due' + (overdue ? ' is-overdue' : '');
      due.textContent = `Due ${formatDateForDisplay(task.dueDate)}`;
      meta.appendChild(due);

      const status = getStatusLabel(task, today);
      const badge = document.createElement('span');
      badge.className = `task-status task-status-${status.tone}`;
      const dot = document.createElement('span');
      dot.className = 'task-status-dot';
      dot.setAttribute('aria-hidden', 'true');
      const badgeText = document.createElement('span');
      badgeText.textContent = status.label;
      badge.append(dot, badgeText);
      meta.appendChild(badge);

      main.appendChild(meta);

      // Actions
      const actions = document.createElement('div');
      actions.className = 'task-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'task-action-btn';
      editBtn.dataset.action = 'edit';
      editBtn.dataset.taskId = task.id;
      editBtn.setAttribute('aria-label', `Edit "${task.name}"`);
      editBtn.title = 'Edit task';
      editBtn.appendChild(createSvgIcon(['M4 20H20', 'M16.5 3.5L20.5 7.5L8 20H4V16L16.5 3.5Z']));
      actions.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'task-action-btn task-action-btn-danger';
      deleteBtn.dataset.action = 'delete';
      deleteBtn.dataset.taskId = task.id;
      deleteBtn.setAttribute('aria-label', `Delete "${task.name}"`);
      deleteBtn.title = 'Delete task';
      deleteBtn.appendChild(createSvgIcon(['M5 7H19', 'M9 7V5H15V7', 'M9 11V16', 'M15 11V16', 'M7 7L8 19H16L17 7']));
      actions.appendChild(deleteBtn);

      row.append(checkWrap, main, actions);
      this.els.listContainer.appendChild(row);
    }
  }

  private renderEmptyState(visibleCount: number, viewState: TaskListViewState): void {
    const isEmpty = visibleCount === 0;
    this.els.emptyState.hidden = !isEmpty;

    if (!isEmpty) {
      return;
    }

    const hasSearch = viewState.search.trim().length > 0;

    if (hasSearch) {
      this.els.emptyTitle.textContent = 'No matching tasks found';
      this.els.emptyMessage.textContent = 'Try a different keyword, clear the search, or switch views.';
      this.els.emptyCreateBtn.hidden = true;
      return;
    }

    switch (viewState.filter) {
      case TaskFilter.Pending:
        this.els.emptyTitle.textContent = "You're all caught up.";
        this.els.emptyMessage.textContent = 'No pending tasks right now.';
        this.els.emptyCreateBtn.hidden = true;
        break;
      case TaskFilter.Completed:
        this.els.emptyTitle.textContent = 'No completed tasks yet.';
        this.els.emptyMessage.textContent = 'Completed tasks will appear here once you finish something.';
        this.els.emptyCreateBtn.hidden = true;
        break;
      case TaskFilter.Overdue:
        this.els.emptyTitle.textContent = 'No overdue tasks.';
        this.els.emptyMessage.textContent = "You're on track.";
        this.els.emptyCreateBtn.hidden = true;
        break;
      case TaskFilter.All:
      default:
        this.els.emptyTitle.textContent = 'No tasks yet.';
        this.els.emptyMessage.textContent = 'Create your first task.';
        this.els.emptyCreateBtn.hidden = false;
        break;
    }
  }

  private renderResultsPill(visibleCount: number, totalCount: number, search: string, filter: TaskFilter): void {
    const isFiltered = filter !== TaskFilter.All || search.trim().length > 0;
    if (isFiltered) {
      const totalLabel = totalCount === 1 ? 'task' : 'tasks';
      this.els.resultsPill.textContent = `${visibleCount} of ${totalCount} ${totalLabel}`;
    } else {
      const label = totalCount === 1 ? 'task' : 'tasks';
      this.els.resultsPill.textContent = `${totalCount} ${label}`;
    }
  }
}
