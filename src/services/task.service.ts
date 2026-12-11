import type { Task, TaskDraft, TaskStats } from '../types/task.js';
import { SortOption, TaskFilter } from '../types/task.js';
import { compareDateOnly, getTodayLocalDateString, isOverdue, isValidDateOnly } from '../utils/date.utils.js';

export const MAX_TASK_NAME_LENGTH = 150;

export interface TaskValidationResult {
  ok: boolean;
  errors: {
    name: string | null;
    dueDate: string | null;
  };
}

export interface TaskMutationResult {
  ok: boolean;
  task: Task | null;
  errors: {
    name: string | null;
    dueDate: string | null;
    form: string | null;
  };
}

export class TaskService {
  private tasks: Task[] = [];

  public constructor(initialTasks: Task[] = []) {
    this.tasks = [...initialTasks];
  }

  public getTasks(): Task[] {
    return [...this.tasks];
  }

  public setTasks(tasks: Task[]): void {
    this.tasks = [...tasks];
  }

  public validateDraft(draft: TaskDraft): TaskValidationResult {
    const nameError = this.validateName(draft.name);
    const dueDateError = this.validateDueDate(draft.dueDate);
    return {
      ok: nameError === null && dueDateError === null,
      errors: {
        name: nameError,
        dueDate: dueDateError
      }
    };
  }

  public addTask(draft: TaskDraft): TaskMutationResult {
    const validation = this.validateDraft(draft);
    if (!validation.ok) {
      return { ok: false, task: null, errors: { ...validation.errors, form: null } };
    }

    const task: Task = {
      id: this.createId(),
      name: draft.name.trim(),
      dueDate: draft.dueDate,
      completed: false,
      createdAt: new Date().toISOString()
    };

    this.tasks = [task, ...this.tasks];
    return { ok: true, task, errors: { name: null, dueDate: null, form: null } };
  }

  public updateTask(id: string, draft: TaskDraft): TaskMutationResult {
    const validation = this.validateDraft(draft);
    if (!validation.ok) {
      return { ok: false, task: null, errors: { ...validation.errors, form: null } };
    }

    const index = this.tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      return {
        ok: false,
        task: null,
        errors: { name: null, dueDate: null, form: 'The task could not be found. It may have been deleted.' }
      };
    }

    const existing = this.tasks[index];
    if (!existing) {
      return {
        ok: false,
        task: null,
        errors: { name: null, dueDate: null, form: 'The task could not be found.' }
      };
    }

    const updated: Task = {
      ...existing,
      name: draft.name.trim(),
      dueDate: draft.dueDate
    };

    const next = [...this.tasks];
    next[index] = updated;
    this.tasks = next;
    return { ok: true, task: updated, errors: { name: null, dueDate: null, form: null } };
  }

  public toggleTask(id: string): TaskMutationResult {
    const index = this.tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      return {
        ok: false,
        task: null,
        errors: { name: null, dueDate: null, form: 'The task could not be found.' }
      };
    }
    const existing = this.tasks[index];
    if (!existing) {
      return {
        ok: false,
        task: null,
        errors: { name: null, dueDate: null, form: 'The task could not be found.' }
      };
    }
    const updated: Task = { ...existing, completed: !existing.completed };
    const next = [...this.tasks];
    next[index] = updated;
    this.tasks = next;
    return { ok: true, task: updated, errors: { name: null, dueDate: null, form: null } };
  }

  public deleteTask(id: string): TaskMutationResult {
    const index = this.tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      return {
        ok: false,
        task: null,
        errors: { name: null, dueDate: null, form: 'The task could not be found.' }
      };
    }
    const existing = this.tasks[index];
    if (!existing) {
      return {
        ok: false,
        task: null,
        errors: { name: null, dueDate: null, form: 'The task could not be found.' }
      };
    }
    this.tasks = this.tasks.filter((t) => t.id !== id);
    return { ok: true, task: existing, errors: { name: null, dueDate: null, form: null } };
  }

  public getTaskById(id: string): Task | null {
    return this.tasks.find((t) => t.id === id) ?? null;
  }

  public getStats(today: string = getTodayLocalDateString()): TaskStats {
    const total = this.tasks.length;
    let completed = 0;
    let overdue = 0;

    for (const task of this.tasks) {
      if (task.completed) {
        completed += 1;
      } else if (isOverdue(task.dueDate, task.completed, today)) {
        overdue += 1;
      }
    }

    const pending = total - completed;
    const completionPercent = total === 0 ? 0 : Math.round((completed / total) * 100);

    return {
      total,
      completed,
      pending,
      overdue,
      completionPercent
    };
  }

  public queryTasks(options: {
    filter: TaskFilter;
    search: string;
    sort: SortOption;
    today?: string;
  }): Task[] {
    const today = options.today ?? getTodayLocalDateString();
    const search = options.search.trim().toLowerCase();

    let result = this.tasks.filter((task) => {
      if (!this.matchesFilter(task, options.filter, today)) {
        return false;
      }
      if (search.length > 0 && !task.name.toLowerCase().includes(search)) {
        return false;
      }
      return true;
    });

    result = this.sortTasks(result, options.sort);
    return result;
  }

  private matchesFilter(task: Task, filter: TaskFilter, today: string): boolean {
    switch (filter) {
      case TaskFilter.All:
        return true;
      case TaskFilter.Completed:
        return task.completed;
      case TaskFilter.Pending:
        return !task.completed;
      case TaskFilter.Overdue:
        return isOverdue(task.dueDate, task.completed, today);
      default: {
        const exhaustive: never = filter;
        return exhaustive;
      }
    }
  }

  private sortTasks(tasks: Task[], sort: SortOption): Task[] {
    const copy = [...tasks];
    copy.sort((a, b) => {
      switch (sort) {
        case SortOption.DueDateAsc: {
          const cmp = compareDateOnly(a.dueDate, b.dueDate);
          return cmp !== 0 ? cmp : this.compareCreated(a, b, 'desc');
        }
        case SortOption.DueDateDesc: {
          const cmp = compareDateOnly(b.dueDate, a.dueDate);
          return cmp !== 0 ? cmp : this.compareCreated(a, b, 'desc');
        }
        case SortOption.CreatedNewest:
          return this.compareCreated(a, b, 'desc');
        case SortOption.CreatedOldest:
          return this.compareCreated(a, b, 'asc');
        case SortOption.NameAsc: {
          const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
          return cmp !== 0 ? cmp : compareDateOnly(a.dueDate, b.dueDate);
        }
        case SortOption.NameDesc: {
          const cmp = b.name.localeCompare(a.name, undefined, { sensitivity: 'base' });
          return cmp !== 0 ? cmp : compareDateOnly(a.dueDate, b.dueDate);
        }
        default: {
          const exhaustive: never = sort;
          return exhaustive;
        }
      }
    });
    return copy;
  }

  private compareCreated(a: Task, b: Task, direction: 'asc' | 'desc'): number {
    const aTime = Date.parse(a.createdAt);
    const bTime = Date.parse(b.createdAt);
    const safeA = Number.isFinite(aTime) ? aTime : 0;
    const safeB = Number.isFinite(bTime) ? bTime : 0;
    if (safeA === safeB) return 0;
    if (direction === 'asc') return safeA < safeB ? -1 : 1;
    return safeA > safeB ? -1 : 1;
  }

  private validateName(name: string): string | null {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      return 'Task name is required.';
    }
    if (trimmed.length > MAX_TASK_NAME_LENGTH) {
      return `Task name must be ${MAX_TASK_NAME_LENGTH} characters or fewer.`;
    }
    return null;
  }

  private validateDueDate(dueDate: string): string | null {
    if (dueDate.trim().length === 0) {
      return 'Due date is required.';
    }
    if (!isValidDateOnly(dueDate)) {
      return 'Please enter a valid due date.';
    }
    return null;
  }

  private createId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    // Fallback for environments without randomUUID.
    const random = Math.random().toString(16).slice(2);
    const time = Date.now().toString(16);
    return `task_${time}_${random}`;
  }
}
