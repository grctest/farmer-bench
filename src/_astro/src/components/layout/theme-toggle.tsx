import { useStore } from '@/hooks/use-store';
import { themeStore } from '@/state/ui-state';

// @lat: [[operator-dashboard#Web client#Components#Theme Toggle]]
type Theme = 'light' | 'dark' | 'system';

const NEXT: Record<Theme, Theme> = {
  system: 'light',
  light: 'dark',
  dark: 'system',
};

const LABEL: Record<Theme, string> = {
  system: 'Auto',
  light: 'Light',
  dark: 'Dark',
};

export function ThemeToggle() {
  const theme = useStore(themeStore) as Theme;
  return (
    <button
      type="button"
      onClick={() => themeStore.set(NEXT[theme])}
      className="rounded border px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
      aria-label={`Theme: ${theme}. Click to change.`}
    >
      {LABEL[theme]}
    </button>
  );
}
