import type { StorageLoadResult, StorageSaveResult, Task } from '../types/task.js';
import { isValidDateOnly } from '../utils/date.utils.js';

const STORAGE_KEY = 'taskflow.tasks.v1';
const THEME_KEY = 'taskflow.theme.v1';
const MAX_TASK_NAME_LENGTH = 150;

export type ThemePreference = 'light' | 'dark';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isValidTaskName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_TASK_NAME_LENGTH;
}

function isValidIsoTimestamp(value: string): boolean {
  if (value.trim().length === 0) return false;
  const time = Date.parse(value);
  return Number.isFinite(time);
}

export function isValidTask(value: unknown): value is Task {
  if (!isRecord(value)) return false;

  const keys = Object.keys(value);
  // Allow only the known keys to avoid silently accepting malformed shapes.
  const allowed = new Set(['id', 'name', 'dueDate', 'completed', 'createdAt']);
  if (keys.some((k) => !allowed.has(k))) {
    // Be tolerant of extra keys? No - stricter is safer and clearer.
    // But to avoid false negatives on harmless extras, we won't reject on extras.
    // Instead we validate required fields below.
  }

  if (!isString(value.id) || value.id.trim().length === 0) return false;
  if (!isString(value.name) || !isValidTaskName(value.name)) return false;
  if (!isString(value.dueDate) || !isValidDateOnly(value.dueDate)) return false;
  if (!isBoolean(value.completed)) return false;
  if (!isString(value.createdAt) || !isValidIsoTimestamp(value.createdAt)) return false;

  return true;
}

function normalizeTask(value: unknown): Task | null {
  if (!isValidTask(value)) {
    return null;
  }
  // value is Task by type guard; create a clean copy with trimmed name.
  return {
    id: value.id,
    name: value.name.trim(),
    dueDate: value.dueDate,
    completed: value.completed,
    createdAt: value.createdAt
  };
}

export class StorageService {
  private readonly storageKey: string;
  private readonly themeKey: string;

  public constructor(storageKey: string = STORAGE_KEY, themeKey: string = THEME_KEY) {
    this.storageKey = storageKey;
    this.themeKey = themeKey;
  }

  private getStorage(): Storage | null {
    try {
      const storage = globalThis.localStorage;
      if (!storage) {
        return null;
      }
      return storage;
    } catch {
      return null;
    }
  }

  public isAvailable(): boolean {
    try {
      const storage = this.getStorage();
      if (!storage) return false;
      const testKey = '__taskflow_storage_test__';
      storage.setItem(testKey, '1');
      storage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  public loadTasks(): StorageLoadResult {
    const storage = this.getStorage();
    if (!storage || !this.isAvailable()) {
      return {
        tasks: [],
        recovered: false,
        notice: 'localStorage is unavailable. Tasks will work in this session but will not be saved.'
      };
    }

    let raw: string | null;
    try {
      raw = storage.getItem(this.storageKey);
    } catch {
      return {
        tasks: [],
        recovered: false,
        notice: 'Unable to read saved tasks from localStorage. Starting with an empty workspace.'
      };
    }

    if (raw === null) {
      return { tasks: [], recovered: false, notice: null };
    }

    if (raw.trim() === '') {
      // Empty string is invalid/corrupted state; do not overwrite.
      return {
        tasks: [],
        recovered: true,
        notice: 'Saved task data was empty or corrupted. Your previous data was not overwritten. You can reset storage to start fresh.'
      };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return {
        tasks: [],
        recovered: true,
        notice: 'Saved task data could not be read (invalid JSON). Your previous data was not overwritten. You can reset storage to start fresh.'
      };
    }

    if (!Array.isArray(parsed)) {
      return {
        tasks: [],
        recovered: true,
        notice: 'Saved task data has an invalid format. Your previous data was not overwritten. You can reset storage to start fresh.'
      };
    }

    const tasks: Task[] = [];
    for (const item of parsed) {
      const normalized = normalizeTask(item);
      if (!normalized) {
        return {
          tasks: [],
          recovered: true,
          notice: 'Some saved task data is invalid or incomplete. Your previous data was not overwritten. You can reset storage to start fresh.'
        };
      }
      tasks.push(normalized);
    }

    // Guard against duplicate IDs in corrupted/hand-edited storage.
    const ids = new Set<string>();
    for (const task of tasks) {
      if (ids.has(task.id)) {
        return {
          tasks: [],
          recovered: true,
          notice: 'Saved task data contains duplicate IDs. Your previous data was not overwritten. You can reset storage to start fresh.'
        };
      }
      ids.add(task.id);
    }

    return { tasks, recovered: false, notice: null };
  }

  public saveTasks(tasks: Task[]): StorageSaveResult {
    const storage = this.getStorage();
    if (!storage || !this.isAvailable()) {
      return {
        ok: false,
        message: 'Could not save tasks because localStorage is unavailable.'
      };
    }

    // Defensive validation before persisting.
    for (const task of tasks) {
      if (!isValidTask(task)) {
        return {
          ok: false,
          message: 'Could not save tasks because the task data was invalid.'
        };
      }
    }

    const payload = JSON.stringify(tasks);
    try {
      storage.setItem(this.storageKey, payload);
      return { ok: true, message: null };
    } catch (error: unknown) {
      const isQuota =
        error instanceof DOMException &&
        (error.name === 'QuotaExceededError' ||
          error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
          error.code === 22);
      if (isQuota) {
        return {
          ok: false,
          message: 'Could not save tasks because browser storage is full. Free up space and try again.'
        };
      }
      return {
        ok: false,
        message: 'Could not save tasks due to a storage error.'
      };
    }
  }

  public resetTasks(): StorageSaveResult {
    const storage = this.getStorage();
    if (!storage || !this.isAvailable()) {
      return { ok: false, message: 'localStorage is unavailable, so storage cannot be reset.' };
    }
    try {
      storage.setItem(this.storageKey, JSON.stringify([]));
      return { ok: true, message: null };
    } catch {
      return { ok: false, message: 'Could not reset stored tasks due to a storage error.' };
    }
  }

  public loadTheme(): ThemePreference | null {
    const storage = this.getStorage();
    if (!storage || !this.isAvailable()) {
      return null;
    }
    try {
      const value = storage.getItem(this.themeKey);
      if (value === 'light' || value === 'dark') {
        return value;
      }
      return null;
    } catch {
      return null;
    }
  }

  public saveTheme(theme: ThemePreference): void {
    const storage = this.getStorage();
    if (!storage || !this.isAvailable()) {
      return;
    }
    try {
      storage.setItem(this.themeKey, theme);
    } catch {
      // Theme persistence is non-critical; ignore silently to avoid blocking UX.
    }
  }

  public getMaxTaskNameLength(): number {
    return MAX_TASK_NAME_LENGTH;
  }

  public getStorageKey(): string {
    return this.storageKey;
  }
}
