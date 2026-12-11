import type { Task, TaskDraft } from '../types/task.js';
import type { TaskMutationResult } from '../services/task.service.js';
import { MAX_TASK_NAME_LENGTH } from '../services/task.service.js';

export interface TaskFormElements {
  modal: HTMLElement;
  backdrop: HTMLElement;
  closeBtn: HTMLButtonElement;
  cancelBtn: HTMLButtonElement;
  form: HTMLFormElement;
  idInput: HTMLInputElement;
  nameInput: HTMLInputElement;
  dueDateInput: HTMLInputElement;
  nameError: HTMLElement;
  dueDateError: HTMLElement;
  formFeedback: HTMLElement;
  title: HTMLElement;
  subtitle: HTMLElement;
  eyebrow: HTMLElement;
  submitLabel: HTMLElement;
  nameCount: HTMLElement;
}

export interface TaskFormHandlers {
  onSubmit: (draft: TaskDraft, editingId: string | null) => TaskMutationResult;
  onSuccess: (result: TaskMutationResult, mode: 'create' | 'edit') => void;
}

export class TaskFormComponent {
  private readonly els: TaskFormElements;
  private readonly handlers: TaskFormHandlers;
  private mode: 'create' | 'edit' = 'create';
  private editingId: string | null = null;
  private lastFocusedElement: HTMLElement | null = null;
  private isOpen = false;
  private readonly keydownHandler: (event: KeyboardEvent) => void;

  public constructor(els: TaskFormElements, handlers: TaskFormHandlers) {
    this.els = els;
    this.handlers = handlers;
    this.keydownHandler = (event: KeyboardEvent) => this.handleKeydown(event);
    this.bind();
  }

  public openCreate(prefillDate?: string): void {
    this.mode = 'create';
    this.editingId = null;
    this.els.eyebrow.textContent = 'New task';
    this.els.title.textContent = 'Create new task';
    this.els.subtitle.textContent = 'Add a clear task name and a due date to stay on track.';
    this.els.submitLabel.textContent = 'Create Task';
    this.els.form.reset();
    this.els.idInput.value = '';
    if (prefillDate) {
      this.els.dueDateInput.value = prefillDate;
    }
    this.clearErrors();
    this.updateNameCount();
    this.setSubmitting(false);
    this.openModal();
  }

  public openEdit(task: Task): void {
    this.mode = 'edit';
    this.editingId = task.id;
    this.els.eyebrow.textContent = 'Edit task';
    this.els.title.textContent = 'Edit task';
    this.els.subtitle.textContent = 'Update the task details and save your changes.';
    this.els.submitLabel.textContent = 'Save changes';
    this.els.form.reset();
    this.els.idInput.value = task.id;
    this.els.nameInput.value = task.name;
    this.els.dueDateInput.value = task.dueDate;
    this.clearErrors();
    this.updateNameCount();
    this.setSubmitting(false);
    this.openModal();
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.els.modal.classList.remove('is-open');
    this.els.modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', this.keydownHandler);

    const focusTarget = this.lastFocusedElement;
    this.lastFocusedElement = null;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      // Restore focus after the modal is hidden.
      window.setTimeout(() => focusTarget.focus(), 0);
    }
  }

  public isModalOpen(): boolean {
    return this.isOpen;
  }

  private bind(): void {
    this.els.closeBtn.addEventListener('click', () => this.close());
    this.els.cancelBtn.addEventListener('click', () => this.close());
    this.els.backdrop.addEventListener('click', () => this.close());

    this.els.form.addEventListener('submit', (event: SubmitEvent) => {
      event.preventDefault();
      this.handleSubmit();
    });

    this.els.nameInput.addEventListener('input', () => {
      this.updateNameCount();
      if (this.els.nameError.textContent) {
        this.els.nameError.textContent = '';
        this.els.nameInput.classList.remove('has-error');
        this.els.nameInput.removeAttribute('aria-invalid');
      }
    });

    this.els.dueDateInput.addEventListener('input', () => {
      if (this.els.dueDateError.textContent) {
        this.els.dueDateError.textContent = '';
        this.els.dueDateInput.classList.remove('has-error');
        this.els.dueDateInput.removeAttribute('aria-invalid');
      }
    });
  }

  private handleSubmit(): void {
    const submitBtn = this.els.form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submitBtn?.disabled) {
      return;
    }

    const draft: TaskDraft = {
      name: this.els.nameInput.value,
      dueDate: this.els.dueDateInput.value
    };

    this.clearErrors();
    if (submitBtn) {
      submitBtn.disabled = true;
    }

    const result = this.handlers.onSubmit(draft, this.editingId);

    if (!result.ok) {
      if (submitBtn) {
        submitBtn.disabled = false;
      }
      this.showErrors(result);
      return;
    }

    const mode = this.mode;
    if (submitBtn) {
      submitBtn.disabled = false;
    }
    this.close();
    this.handlers.onSuccess(result, mode);
  }

  private showErrors(result: TaskMutationResult): void {
    if (result.errors.name) {
      this.els.nameError.textContent = result.errors.name;
      this.els.nameInput.classList.add('has-error');
      this.els.nameInput.setAttribute('aria-invalid', 'true');
    }
    if (result.errors.dueDate) {
      this.els.dueDateError.textContent = result.errors.dueDate;
      this.els.dueDateInput.classList.add('has-error');
      this.els.dueDateInput.setAttribute('aria-invalid', 'true');
    }
    if (result.errors.form) {
      this.els.formFeedback.textContent = result.errors.form;
    }

    // Focus first invalid field.
    if (result.errors.name) {
      this.els.nameInput.focus();
    } else if (result.errors.dueDate) {
      this.els.dueDateInput.focus();
    }
  }

  private clearErrors(): void {
    this.els.nameError.textContent = '';
    this.els.dueDateError.textContent = '';
    this.els.formFeedback.textContent = '';
    this.els.nameInput.classList.remove('has-error');
    this.els.dueDateInput.classList.remove('has-error');
    this.els.nameInput.removeAttribute('aria-invalid');
    this.els.dueDateInput.removeAttribute('aria-invalid');
  }

  private setSubmitting(isSubmitting: boolean): void {
    const submitBtn = this.els.form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = isSubmitting;
    }
  }

  private openModal(): void {
    this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.isOpen = true;
    this.els.modal.classList.add('is-open');
    this.els.modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    document.addEventListener('keydown', this.keydownHandler);

    // Focus the name input after render.
    window.requestAnimationFrame(() => {
      this.els.nameInput.focus();
    });
  }

  private handleKeydown(event: KeyboardEvent): void {
    if (!this.isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key === 'Tab') {
      this.trapFocus(event);
    }
  }

  private trapFocus(event: KeyboardEvent): void {
    const focusable = this.getFocusableElements();
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (!first || !last) return;

    if (event.shiftKey) {
      if (active === first || active === this.els.modal) {
        event.preventDefault();
        last.focus();
      }
    } else {
      if (active === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  private getFocusableElements(): HTMLElement[] {
    const selector = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[href]',
      '[tabindex]:not([tabindex="-1"])'
    ].join(',');

    return Array.from(this.els.modal.querySelectorAll<HTMLElement>(selector)).filter((el) => {
      return !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true';
    });
  }

  private updateNameCount(): void {
    const length = this.els.nameInput.value.length;
    this.els.nameCount.textContent = `${length}/${MAX_TASK_NAME_LENGTH}`;
    this.els.nameCount.classList.toggle('is-near-limit', length >= MAX_TASK_NAME_LENGTH - 20 && length < MAX_TASK_NAME_LENGTH);
    this.els.nameCount.classList.toggle('is-at-limit', length >= MAX_TASK_NAME_LENGTH);
  }
}
