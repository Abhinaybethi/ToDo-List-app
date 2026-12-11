import test from 'node:test';
import assert from 'node:assert/strict';

import { TaskService } from '../dist/services/task.service.js';
import { StorageService } from '../dist/services/storage.service.js';
import { isOverdue } from '../dist/utils/date.utils.js';

class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  key(index) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key) {
    this.map.delete(key);
  }
  setItem(key, value) {
    this.map.set(String(key), String(value));
  }
}

function installMockLocalStorage() {
  const storage = new MemoryStorage();
  globalThis.localStorage = storage;
  // Also provide window for any code paths that might check it.
  globalThis.window = globalThis;
  return storage;
}

function makeTask(overrides = {}) {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    name: overrides.name ?? 'Sample task',
    dueDate: overrides.dueDate ?? '2026-04-15',
    completed: overrides.completed ?? false,
    createdAt: overrides.createdAt ?? '2026-04-10T10:00:00.000Z'
  };
}

test('1. adds a valid task', () => {
  installMockLocalStorage();
  const service = new TaskService();
  const result = service.addTask({ name: 'Write project plan', dueDate: '2026-04-20' });

  assert.equal(result.ok, true);
  assert.ok(result.task);
  assert.equal(result.task.name, 'Write project plan');
  assert.equal(result.task.dueDate, '2026-04-20');
  assert.equal(result.task.completed, false);
  assert.match(result.task.id, /.+/);
  assert.equal(service.getTasks().length, 1);
});

test('2. rejects an empty task name', () => {
  installMockLocalStorage();
  const service = new TaskService();
  const result = service.addTask({ name: '   ', dueDate: '2026-04-20' });

  assert.equal(result.ok, false);
  assert.equal(result.task, null);
  assert.match(result.errors.name ?? '', /required/i);
  assert.equal(service.getTasks().length, 0);
});

test('3. rejects an invalid due date', () => {
  installMockLocalStorage();
  const service = new TaskService();

  const invalidFormat = service.addTask({ name: 'Task', dueDate: '2026/04/20' });
  assert.equal(invalidFormat.ok, false);
  assert.match(invalidFormat.errors.dueDate ?? '', /valid due date/i);

  const impossibleDate = service.addTask({ name: 'Task', dueDate: '2026-02-31' });
  assert.equal(impossibleDate.ok, false);
  assert.match(impossibleDate.errors.dueDate ?? '', /valid due date/i);

  assert.equal(service.getTasks().length, 0);
});

test('4. marks a task as completed', () => {
  installMockLocalStorage();
  const service = new TaskService();
  const added = service.addTask({ name: 'Finish report', dueDate: '2026-04-20' });
  assert.ok(added.task);

  const toggled = service.toggleTask(added.task.id);
  assert.equal(toggled.ok, true);
  assert.ok(toggled.task);
  assert.equal(toggled.task.completed, true);
  assert.equal(service.getTasks()[0].completed, true);
});

test('5. changes a completed task back to pending', () => {
  installMockLocalStorage();
  const service = new TaskService();
  const added = service.addTask({ name: 'Review PR', dueDate: '2026-04-20' });
  assert.ok(added.task);

  service.toggleTask(added.task.id); // complete
  const toggledBack = service.toggleTask(added.task.id); // pending

  assert.equal(toggledBack.ok, true);
  assert.ok(toggledBack.task);
  assert.equal(toggledBack.task.completed, false);
});

test('6. deletes a task', () => {
  installMockLocalStorage();
  const service = new TaskService();
  const a = service.addTask({ name: 'Task A', dueDate: '2026-04-20' });
  const b = service.addTask({ name: 'Task B', dueDate: '2026-04-21' });
  assert.ok(a.task);
  assert.ok(b.task);
  assert.equal(service.getTasks().length, 2);

  const deleted = service.deleteTask(a.task.id);
  assert.equal(deleted.ok, true);
  assert.equal(service.getTasks().length, 1);
  assert.equal(service.getTasks()[0].id, b.task.id);
});

test('7. edits an existing task', () => {
  installMockLocalStorage();
  const service = new TaskService();
  const added = service.addTask({ name: 'Old name', dueDate: '2026-04-20' });
  assert.ok(added.task);

  const updated = service.updateTask(added.task.id, { name: 'New name', dueDate: '2026-04-25' });
  assert.equal(updated.ok, true);
  assert.ok(updated.task);
  assert.equal(updated.task.name, 'New name');
  assert.equal(updated.task.dueDate, '2026-04-25');
  assert.equal(updated.task.id, added.task.id);
  assert.equal(service.getTasks()[0].name, 'New name');
});

test('8. restores tasks from localStorage', () => {
  const storageMock = installMockLocalStorage();
  const storage = new StorageService();
  const tasks = [
    makeTask({ id: '11111111-1111-4111-8111-111111111111', name: 'Persisted task', dueDate: '2026-04-20', completed: false, createdAt: '2026-04-10T10:00:00.000Z' })
  ];

  const save = storage.saveTasks(tasks);
  assert.equal(save.ok, true);
  assert.equal(typeof storageMock.getItem('taskflow.tasks.v1'), 'string');

  const loaded = storage.loadTasks();
  assert.equal(loaded.recovered, false);
  assert.equal(loaded.notice, null);
  assert.equal(loaded.tasks.length, 1);
  assert.equal(loaded.tasks[0].name, 'Persisted task');
  assert.equal(loaded.tasks[0].id, '11111111-1111-4111-8111-111111111111');
});

test('9. handles corrupted storage data safely', () => {
  const storageMock = installMockLocalStorage();
  storageMock.setItem('taskflow.tasks.v1', '{not valid json');

  const storage = new StorageService();
  const loaded = storage.loadTasks();

  assert.equal(loaded.recovered, true);
  assert.deepEqual(loaded.tasks, []);
  assert.match(loaded.notice ?? '', /not overwritten/i);
  // Corrupted data must remain untouched.
  assert.equal(storageMock.getItem('taskflow.tasks.v1'), '{not valid json');
});

test('10. classifies overdue tasks correctly and computes dashboard stats', () => {
  installMockLocalStorage();
  const today = '2026-04-10';

  assert.equal(isOverdue('2026-04-09', false, today), true);
  assert.equal(isOverdue('2026-04-10', false, today), false);
  assert.equal(isOverdue('2026-04-11', false, today), false);
  assert.equal(isOverdue('2026-04-09', true, today), false); // completed never overdue

  const service = new TaskService([
    makeTask({ id: 'a', name: 'Overdue', dueDate: '2026-04-01', completed: false }),
    makeTask({ id: 'b', name: 'Completed past due', dueDate: '2026-04-01', completed: true }),
    makeTask({ id: 'c', name: 'Pending future', dueDate: '2026-04-15', completed: false }),
    makeTask({ id: 'd', name: 'Completed future', dueDate: '2026-04-15', completed: true })
  ]);

  const stats = service.getStats(today);
  assert.deepEqual(stats, {
    total: 4,
    completed: 2,
    pending: 2, // includes overdue incomplete task
    overdue: 1, // only incomplete past-due
    completionPercent: 50
  });
});
