/**
 * Date utilities use local calendar dates for date-only values (YYYY-MM-DD)
 * to avoid UTC timezone off-by-one bugs.
 */

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function getTodayLocalDateString(): string {
  const now = new Date();
  return toLocalDateString(now);
}

export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function parseDateOnlyToLocalDate(value: string): Date | null {
  if (!isValidDateOnly(value)) {
    return null;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  return new Date(Number(yearStr), Number(monthStr) - 1, Number(dayStr));
}

export function formatDateForDisplay(value: string): string {
  const date = parseDateOnlyToLocalDate(value);
  if (!date) {
    return 'Invalid date';
  }
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export function isOverdue(dueDate: string, completed: boolean, today: string = getTodayLocalDateString()): boolean {
  if (completed) {
    return false;
  }
  if (!isValidDateOnly(dueDate) || !isValidDateOnly(today)) {
    return false;
  }
  // Lexicographic compare is safe for YYYY-MM-DD.
  return dueDate < today;
}

export function compareDateOnly(a: string, b: string): number {
  // Both expected to be YYYY-MM-DD; fall back safely.
  if (a === b) return 0;
  if (!isValidDateOnly(a) && !isValidDateOnly(b)) return 0;
  if (!isValidDateOnly(a)) return 1;
  if (!isValidDateOnly(b)) return -1;
  return a < b ? -1 : 1;
}
