import { atom } from 'nanostores';

// @lat: [[operator-dashboard#Web client#Components#Toast Store]]
export type ToastVariant = 'default' | 'success' | 'destructive';

export interface ToastItem {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly variant: ToastVariant;
  /** Milestone celebration; the toaster adds the level-3 motion class. */
  readonly celebrate?: boolean;
}

export const toasts = atom<readonly ToastItem[]>([]);

const DISMISS_MS = 6_000;

export function dismissToast(id: string): void {
  toasts.set(toasts.get().filter((toast) => toast.id !== id));
}

export function pushToast(input: {
  readonly title: string;
  readonly description?: string;
  readonly variant?: ToastVariant;
  readonly celebrate?: boolean;
}): string {
  const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  toasts.set([
    ...toasts.get(),
    {
      id,
      title: input.title,
      ...(input.description === undefined
        ? {}
        : { description: input.description }),
      variant: input.variant ?? 'default',
      ...(input.celebrate === true ? { celebrate: true } : {}),
    },
  ]);
  if (typeof window !== 'undefined') {
    window.setTimeout(() => dismissToast(id), DISMISS_MS);
  }
  return id;
}
