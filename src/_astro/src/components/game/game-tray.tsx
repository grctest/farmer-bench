import { useState, type ReactNode } from 'react';
import type { TrayTab } from '@/game/tray-tabs';

// @lat: [[operator-dashboard#Web client#Components#Game tray]]
export interface TrayPanel {
  readonly id: TrayTab;
  readonly label: string;
  /** Small count shown after the label, e.g. unread journal lines. */
  readonly badge?: number;
  /** When set, the tab shows a lock and explains how to unlock it. */
  readonly lockedReason?: string;
  readonly content: ReactNode;
}

/**
 * Right-hand tray: every reference panel one click away, one at a time.
 * Tabs keep the farm visible while the player reads, unlike a modal sheet.
 * Controlled by the island when keyboard shortcuts drive the tabs.
 */
export function GameTray({
  panels,
  tab,
  onTabChange,
}: {
  panels: readonly TrayPanel[];
  tab?: TrayTab;
  onTabChange?: (tab: TrayTab) => void;
}) {
  const [inner, setInner] = useState<TrayTab>('home');
  const selected = tab ?? inner;
  const select = (id: TrayTab): void => {
    if (onTabChange === undefined) setInner(id);
    else onTabChange(id);
  };
  const active = panels.find((panel) => panel.id === selected) ?? panels[0];
  if (active === undefined) return null;
  return (
    <div className="space-y-2">
      <div
        role="tablist"
        aria-label="Farm panels"
        className="flex flex-wrap gap-1"
      >
        {panels.map((panel) => {
          const isActive = panel.id === active.id;
          return (
            <button
              key={panel.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`tray-panel-${panel.id}`}
              id={`tray-tab-${panel.id}`}
              onClick={() => select(panel.id)}
              title={panel.lockedReason}
              className={`fb-focus rounded-full border px-2.5 py-1 text-sm ${
                isActive ? 'bg-foreground text-background' : 'hover:bg-muted'
              }`}
            >
              {panel.label}
              {panel.lockedReason === undefined ? null : (
                <span className="ml-1 text-[11px] opacity-70">locked</span>
              )}
              {panel.badge === undefined || panel.badge === 0 ? null : (
                <span className="ml-1 tabular-nums opacity-70">
                  {panel.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`tray-panel-${active.id}`}
        aria-labelledby={`tray-tab-${active.id}`}
        className="space-y-3"
      >
        {active.lockedReason === undefined ? (
          active.content
        ) : (
          <div className="rounded-xl border border-dashed bg-card p-4 text-sm">
            <p className="font-medium">{active.label} is not open yet</p>
            <p className="mt-1 text-muted-foreground">{active.lockedReason}</p>
          </div>
        )}
      </div>
    </div>
  );
}
