import type { Task } from '../types/task.js';
import { TaskFilter } from '../types/task.js';
import { formatDateForDisplay, getTodayLocalDateString, isOverdue } from '../utils/date.utils.js';

export interface TaskListElements {
  tableBody: HTMLTableSectionElement;
  cardsContainer: HTMLElement;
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

function getStatusLabel(task: Task, today: string): { label: string; className: string } {
  if (task.completed) {
    return { label: 'Completed', className: 'badge-completed' };
  }
  if (isOverdue(task.dueDate, false, today)) {
    return { label: 'Overdue', className: 'badge-overdue' };
  }
  return { label: 'Pending', className: 'badge-pending' };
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
    path.setAttribute('stroke-width', '1.8');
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
    this.renderTable(tasks, today);
    this.renderCards(tasks, today);
    this.renderEmptyState(tasks.length, viewState);
    this.renderResultsPill(tasks.length, viewState.totalCount, viewState.search, viewState.filter);
  }

  private bind(): void {
    // Event delegation for table actions.
    this.els.tableBody.addEventListener('click', (event: MouseEvent) => {
      this.handleActionEvent(event);
    });
    this.els.tableBody.addEventListener('change', (event: Event) => {
      this.handleToggleEvent(event);
    });

    // Event delegation for card actions.
    this.els.cardsContainer.addEventListener('click', (event: MouseEvent) => {
      this.handleActionEvent(event);
    });
    this.els.cardsContainer.addEventListener('change', (event: Event) => {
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

  private renderTable(tasks: Task[], today: string): void {
    this.els.tableBody.replaceChildren();

    for (const task of tasks) {
      const tr = document.createElement('tr');
      tr.dataset.taskId = task.id;

      // Checkbox cell
      const tdCheck = document.createElement('td');
      tdCheck.className = 'col-status';
      const checkboxWrap = document.createElement('div');
      checkboxWrap.className = 'checkbox-wrap';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'task-checkbox';
      checkbox.checked = task.completed;
      checkbox.dataset.action = 'toggle';
      checkbox.dataset.taskId = task.id;
      checkbox.setAttribute('aria-label', `Mark "${task.name}" as ${task.completed ? 'pending' : 'completed'}`);
      checkboxWrap.appendChild(checkbox);
      tdCheck.appendChild(checkboxWrap);

      // Name cell
      const tdName = document.createElement('td');
      tdName.className = 'col-name';
      const nameWrap = document.createElement('div');
      nameWrap.className = 'task-name-wrap';
      const nameEl = document.createElement('p');
      nameEl.className = 'task-name' + (task.completed ? ' is-completed' : '');
      nameEl.textContent = task.name; // Safe: textContent
      nameWrap.appendChild(nameEl);
      const metaEl = document.createElement('p');
      metaEl.className = 'task-meta';
      metaEl.textContent = task.completed ? 'Completed' : (isOverdue(task.dueDate, false, today) ? 'Past due date' : 'On your list');
      nameWrap.appendChild(metaEl);
      tdName.appendChild(nameWrap);

      // Due date cell
      const tdDue = document.createElement('td');
      tdDue.className = 'col-due';
      const dueEl = document.createElement('span');
      const overdue = isOverdue(task.dueDate, task.completed, today);
      dueEl.className = 'due-date' + (overdue ? ' is-overdue' : '');
      dueEl.textContent = formatDateForDisplay(task.dueDate);
      tdDue.appendChild(dueEl);

      // Status cell
      const tdStatus = document.createElement('td');
      tdStatus.className = 'col-badge';
      tdStatus.appendChild(this.createBadge(task, today));

      // Actions cell
      const tdActions = document.createElement('td');
      tdActions.className = 'col-actions actions-cell';
      const actionGroup = document.createElement('div');
      actionGroup.className = 'action-group';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'action-btn action-btn-edit';
      editBtn.dataset.action = 'edit';
      editBtn.dataset.taskId = task.id;
      editBtn.setAttribute('aria-label', `Edit "${task.name}"`);
      editBtn.title = 'Edit task';
      editBtn.appendChild(createSvgIcon(['M4 20H20', 'M16.5 3.5L20.5 7.5L8 20H4V16L16.5 3.5Z']));
      actionGroup.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'action-btn action-btn-delete';
      deleteBtn.dataset.action = 'delete';
      deleteBtn.dataset.taskId = task.id;
      deleteBtn.setAttribute('aria-label', `Delete "${task.name}"`);
      deleteBtn.title = 'Delete task';
      deleteBtn.appendChild(createSvgIcon(['M5 7H19', 'M9 7V5H15V7', 'M9 11V16', 'M15 11V16', 'M7 7L8 19H16L17 7']));
      actionGroup.appendChild(deleteBtn);

      tdActions.appendChild(actionGroup);

      tr.append(tdCheck, tdName, tdDue, tdStatus, tdActions);
      this.els.tableBody.appendChild(tr);
    }
  }

  private renderCards(tasks: Task[], today: string): void {
    this.els.cardsContainer.replaceChildren();

    for (const task of tasks) {
      const card = document.createElement('article');
      card.className = 'task-card';
      card.dataset.taskId = task.id;

      const top = document.createElement('div');
      top.className = 'task-card-top';

      const checkWrap = document.createElement('div');
      checkWrap.className = 'task-card-check';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'task-checkbox';
      checkbox.checked = task.completed;
      checkbox.dataset.action = 'toggle';
      checkbox.dataset.taskId = task.id;
      checkbox.setAttribute('aria-label', `Mark "${task.name}" as ${task.completed ? 'pending' : 'completed'}`);
      checkWrap.appendChild(checkbox);

      const main = document.createElement('div');
      main.className = 'task-card-main';

      const titleRow = document.createElement('div');
      titleRow.className = 'task-card-title-row';
      const nameEl = document.createElement('p');
      nameEl.className = 'task-card-name' + (task.completed ? ' is-completed' : '');
      nameEl.textContent = task.name; // Safe
      titleRow.appendChild(nameEl);
      main.appendChild(titleRow);

      const meta = document.createElement('div');
      meta.className = 'task-card-meta';

      const dueItem = document.createElement('span');
      dueItem.className = 'task-card-meta-item due-date' + (isOverdue(task.dueDate, task.completed, today) ? ' is-overdue' : '');
      dueItem.textContent = `Due ${formatDateForDisplay(task.dueDate)}`;
      meta.appendChild(dueItem);

      main.appendChild(meta);
      top.append(checkWrap, main);

      const footer = document.createElement('div');
      footer.className = 'task-card-footer';
      footer.appendChild(this.createBadge(task, today));

      const actions = document.createElement('div');
      actions.className = 'task-card-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'card-action-btn';
      editBtn.dataset.action = 'edit';
      editBtn.dataset.taskId = task.id;
      editBtn.setAttribute('aria-label', `Edit "${task.name}"`);
      editBtn.appendChild(createSvgIcon(['M4 20H20', 'M16.5 3.5L20.5 7.5L8 20H4V16L16.5 3.5Z']));
      const editText = document.createElement('span');
      editText.textContent = 'Edit';
      editBtn.appendChild(editText);

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'card-action-btn card-action-btn-danger';
      deleteBtn.dataset.action = 'delete';
      deleteBtn.dataset.taskId = task.id;
      deleteBtn.setAttribute('aria-label', `Delete "${task.name}"`);
      deleteBtn.appendChild(createSvgIcon(['M5 7H19', 'M9 7V5H15V7', 'M9 11V16', 'M15 11V16', 'M7 7L8 19H16L17 7']));
      const deleteText = document.createElement('span');
      deleteText.textContent = 'Delete';
      deleteBtn.appendChild(deleteText);

      actions.append(editBtn, deleteBtn);
      footer.appendChild(actions);

      card.append(top, footer);
      this.els.cardsContainer.appendChild(card);
    }
  }

  private createBadge(task: Task, today: string): HTMLElement {
    const status = getStatusLabel(task, today);
    const badge = document.createElement('span');
    badge.className = `badge ${status.className}`;
    const dot = document.createElement('span');
    dot.className = 'badge-dot';
    dot.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.textContent = status.label;
    badge.append(dot, text);
    return badge;
  }

  private renderEmptyState(visibleCount: number, viewState: TaskListViewState): void {
    const isEmpty = visibleCount === 0;
    this.els.emptyState.hidden = !isEmpty;

    if (!isEmpty) {
      return;
    }

    const hasSearch = viewState.search.trim().length > 0;
    const isFiltered = viewState.filter !== TaskFilter.All;

    if (viewState.totalCount === 0) {
      this.els.emptyTitle.textContent = 'No tasks yet';
      this.els.emptyMessage.textContent = 'Create your first task to start building momentum and keep your day organized.';
      this.els.emptyCreateBtn.hidden = false;
      return;
    }

    this.els.emptyCreateBtn.hidden = false;

    if (hasSearch && isFiltered) {
      this.els.emptyTitle.textContent = 'No matching tasks';
      this.els.emptyMessage.textContent = 'No tasks match your search and the selected filter. Try a different keyword or filter.';
      return;
    }

    if (hasSearch) {
      this.els.emptyTitle.textContent = 'No matching tasks';
      this.els.emptyMessage.textContent = `No tasks match "${viewState.search.trim()}". Try a different search term.`;
      return;
    }

    switch (viewState.filter) {
      case TaskFilter.Pending:
        this.els.emptyTitle.textContent = 'No pending tasks';
        this.els.emptyMessage.textContent = 'You have no pending tasks. Everything on your list is complete or you can add a new task.';
        break;
      case TaskFilter.Completed:
        this.els.emptyTitle.textContent = 'No completed tasks yet';
        this.els.emptyMessage.textContent = 'Tasks you mark as completed will appear here.';
        break;
      case TaskFilter.Overdue:
        this.els.emptyTitle.textContent = 'No overdue tasks';
        this.els.emptyMessage.textContent = 'Nice work — nothing is overdue right now.';
        break;
      case TaskFilter.All:
      default:
        this.els.emptyTitle.textContent = 'No tasks to show';
        this.els.emptyMessage.textContent = 'Try adjusting your filters or create a new task.';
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
