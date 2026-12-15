// @lat: [[operator-dashboard#Web client#Game logic#Tray tabs]]
export type TrayTab = 'home' | 'journal' | 'quests' | 'crew' | 'plan';

export interface TrayTabDef {
  readonly id: TrayTab;
  readonly label: string;
  /** Single-key shortcut, documented in the keyboard help. */
  readonly key: string;
}

export const TRAY_TABS: readonly TrayTabDef[] = [
  { id: 'home', label: 'Home', key: 'h' },
  { id: 'journal', label: 'Journal', key: 'j' },
  { id: 'quests', label: 'Quests', key: 'q' },
  { id: 'crew', label: 'Crew', key: 'c' },
  { id: 'plan', label: 'Plan', key: 'p' },
];

export function trayTabForKey(key: string): TrayTab | undefined {
  return TRAY_TABS.find((tab) => tab.key === key)?.id;
}
