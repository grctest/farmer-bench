import { useEffect } from 'react';
import { useStore } from '@/hooks/use-store';
import {
  densityStore,
  eventRailStore,
  reduceMotionStore,
  themeStore,
} from '@/state/ui-state';

// @lat: [[operator-dashboard#Web client#Islands and pages#Preferences applier]]
export function PreferencesApplier() {
  const theme = useStore(themeStore);
  const density = useStore(densityStore);
  const eventRail = useStore(eventRailStore);
  const reduceMotion = useStore(reduceMotionStore);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark =
        theme === 'dark' ||
        (theme === 'system' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    if (theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset['density'] = density;
  }, [density]);

  useEffect(() => {
    document.documentElement.dataset['eventRail'] = eventRail ? 'on' : 'off';
  }, [eventRail]);

  useEffect(() => {
    document.documentElement.dataset['motion'] = reduceMotion
      ? 'reduced'
      : 'full';
  }, [reduceMotion]);

  return null;
}
