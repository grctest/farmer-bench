import { cn } from 'cn';
import { useRef } from 'react';
import { buttonVariants } from '@/components/ui/button';

// @lat: [[operator-dashboard#Web client#Components#Workspace Tabs]]
/** One tab a workspace can show. */
export interface WorkspaceTab {
  readonly id: string;
  readonly label: string;
  /** Optional count or state word shown beside the label, never colour-only. */
  readonly badge?: string;
}

/**
 * Shared workspace tab strip. Purpose: every workspace (crop protection,
 * herd page, storage) reads the same controls - one labelled tablist, roving
 * tabindex and arrow/Home/End keys - instead of each desk re-implementing
 * them. Owner: this file. Sync: the selected id is owned by the desk, so the
 * strip never decides which view is active.
 */
export function WorkspaceTabs({
  tabs,
  active,
  onSelect,
  label,
  className,
}: {
  tabs: readonly WorkspaceTab[];
  active: string;
  onSelect: (id: string) => void;
  label: string;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (index: number, delta: 'first' | 'last' | number): void => {
    const next =
      delta === 'first'
        ? 0
        : delta === 'last'
          ? tabs.length - 1
          : (index + delta + tabs.length) % tabs.length;
    const target = tabs[next];
    if (target === undefined) return;
    onSelect(target.id);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label={label}
      className={className === undefined ? 'flex gap-1' : className}
    >
      {tabs.map((tab, index) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            className={cn(
              buttonVariants({
                size: 'sm',
                variant: selected ? 'default' : 'outline',
              }),
            )}
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(tab.id)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') {
                event.preventDefault();
                move(index, 1);
              } else if (event.key === 'ArrowLeft') {
                event.preventDefault();
                move(index, -1);
              } else if (event.key === 'Home') {
                event.preventDefault();
                move(index, 'first');
              } else if (event.key === 'End') {
                event.preventDefault();
                move(index, 'last');
              }
            }}
          >
            {tab.label}
            {tab.badge === undefined ? null : (
              <span className="ml-1 tabular-nums opacity-80">{tab.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
