import { useEffect, useState } from 'react';
import { reduceMotionStore } from '@/state/ui-state';
import { useStore } from './use-store';

// @lat: [[web-client#Web client#API client and state#Stores and hooks#Persisted UI preferences]]
/**
 * True when the player asked for less motion, either through the OS setting
 * or the dashboard's own preference. JS-driven animation must honour it the
 * same way the CSS `prefers-reduced-motion` block does.
 */
export function useReducedMotion(): boolean {
  const manual = useStore(reduceMotionStore);
  const [system, setSystem] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystem(query.matches);
    const onChange = (): void => setSystem(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return manual || system;
}
