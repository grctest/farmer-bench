import { dismissToast, toasts } from '@/components/common/toast-store';
import { useStore } from '@/hooks/use-store';

// @lat: [[operator-dashboard#Web client#Components#Toaster]]
const VARIANT_CLASSES: Record<string, string> = {
  default: 'border-border bg-card text-card-foreground',
  success: 'border-success/40 bg-success/10 text-foreground',
  destructive: 'border-destructive/40 bg-destructive/10 text-foreground',
};

export function Toaster() {
  const items = useStore(toasts);
  return (
    <section
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2"
    >
      {items.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto rounded-lg border p-3 shadow-lg ${
            VARIANT_CLASSES[toast.variant] ?? VARIANT_CLASSES['default']
          } ${toast.celebrate === true ? 'fb-fanfare ring-2 ring-success/40' : ''}`}
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium">{toast.title}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="rounded px-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              ×
            </button>
          </div>
          {toast.description === undefined ? null : (
            <p className="mt-1 text-xs text-muted-foreground">
              {toast.description}
            </p>
          )}
        </div>
      ))}
    </section>
  );
}
