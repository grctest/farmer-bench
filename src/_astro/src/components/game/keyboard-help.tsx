import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { TRAY_TABS } from '@/game/tray-tabs';
import { useFocusTrap } from '@/hooks/use-focus-trap';

// @lat: [[operator-dashboard#Web client#Components#Keyboard shortcuts dialog]]
const FIXED_SHORTCUTS: readonly (readonly [string, string])[] = [
  ['?', 'Open this shortcut list'],
  ['n', 'Next phase'],
  ['r', 'Rest… (sleep dialog)'],
  ['Esc', 'Close the open dialog'],
  ['⌘/Ctrl + Enter', 'Confirm the open action'],
];

export function KeyboardHelp({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  if (!open) return null;
  const shortcuts = [
    ...FIXED_SHORTCUTS,
    ...TRAY_TABS.map(
      (tab) => [tab.key, `Open the ${tab.label} panel`] as const,
    ),
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="keyboard-help-heading"
        className="fb-rise w-full max-w-md rounded-xl border bg-background p-5 shadow-xl"
      >
        <h2 id="keyboard-help-heading" className="text-xl font-semibold">
          Keyboard shortcuts
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Shortcuts are ignored while you type or while a dialog is open.
        </p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-sm">
          {shortcuts.map(([keys, label]) => (
            <div key={keys} className="contents">
              <dt>
                <Kbd>{keys}</Kbd>
              </dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex justify-end">
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
