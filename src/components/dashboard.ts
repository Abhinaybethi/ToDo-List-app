import type { TaskStats } from '../types/task.js';

export interface DashboardElements {
  statTotal: HTMLElement;
  statCompleted: HTMLElement;
  statPending: HTMLElement;
  statOverdue: HTMLElement;
  progressSummary: HTMLElement;
  progressPercent: HTMLElement;
  progressBar: HTMLElement;
  progressTrack: HTMLElement;
  progressNote: HTMLElement;
}

export class DashboardComponent {
  private readonly els: DashboardElements;

  public constructor(els: DashboardElements) {
    this.els = els;
  }

  public render(stats: TaskStats): void {
    this.els.statTotal.textContent = String(stats.total);
    this.els.statCompleted.textContent = String(stats.completed);
    this.els.statPending.textContent = String(stats.pending);
    this.els.statOverdue.textContent = String(stats.overdue);

    const percent = this.clampPercent(stats.completionPercent);
    this.els.progressSummary.textContent = `${stats.completed} of ${stats.total} task${stats.total === 1 ? '' : 's'} completed`;
    this.els.progressPercent.textContent = `${percent}%`;
    this.els.progressBar.style.width = `${percent}%`;
    this.els.progressTrack.setAttribute('aria-valuenow', String(percent));

    this.els.progressNote.textContent = this.getProgressNote(stats);
  }

  private clampPercent(value: number): number {
    if (!Number.isFinite(value)) return 0;
    if (value < 0) return 0;
    if (value > 100) return 100;
    return Math.round(value);
  }

  private getProgressNote(stats: TaskStats): string {
    if (stats.total === 0) {
      return 'Add a task to start tracking your progress.';
    }
    if (stats.overdue > 0) {
      return `You have ${stats.overdue} overdue task${stats.overdue === 1 ? '' : 's'}. Clearing them will make the biggest impact.`;
    }
    if (stats.completed === stats.total) {
      return 'Everything is complete. Great work staying on top of your tasks.';
    }
    if (stats.completionPercent >= 70) {
      return 'You are close to the finish line. Keep the momentum going.';
    }
    if (stats.completed === 0) {
      return 'No tasks completed yet. Start with the smallest task to build momentum.';
    }
    return 'Steady progress. Keep checking tasks off one by one.';
  }
}
