export interface Task {
  id: string;
  name: string;
  dueDate: string; // ISO date-only string: YYYY-MM-DD
  completed: boolean;
  createdAt: string; // ISO timestamp
}

export enum TaskFilter {
  All = 'all',
  Pending = 'pending',
  Completed = 'completed',
  Overdue = 'overdue'
}

export enum SortOption {
  DueDateAsc = 'due-date-asc',
  DueDateDesc = 'due-date-desc',
  CreatedNewest = 'created-newest',
  CreatedOldest = 'created-oldest',
  NameAsc = 'name-asc',
  NameDesc = 'name-desc'
}

export type TaskStatus = 'completed' | 'pending' | 'overdue';

export interface TaskDraft {
  name: string;
  dueDate: string;
}

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  completionPercent: number;
}

export interface StorageLoadResult {
  tasks: Task[];
  recovered: boolean;
  notice: string | null;
}

export interface StorageSaveResult {
  ok: boolean;
  message: string | null;
}

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  tone: ToastTone;
}
