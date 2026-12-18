import { useEffect, useRef } from 'react';
import { type TrayTab, trayTabForKey } from '@/game/tray-tabs';

// @lat: [[web-client#Web client#API client and state#Stores and hooks#Interaction and rendering hooks]]
export interface HotkeyHandlers {
  readonly onAdvance?: () => void;
  readonly onRest?: () => void;
  readonly onHelp?: () => void;
  readonly onTray?: (tab: TrayTab) => void;
  /**
   * True while a submission is in flight. Advance and rest stay ignored so a
   * held key cannot stack a second round on top of the pending one; help and
   * tray navigation still work.
   */
  readonly inFlight?: boolean;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.closest('input, textarea, select, [contenteditable="true"]') !== null
  );
}

/**
 * Single-key game shortcuts. Ignored while typing, while a modal dialog is
 * open, on key repeat, and - for advance and rest - while a submission is in
 * flight, so `n` never advances the clock behind an open form or a pending turn.
 */
export function useHotkeys(handlers: HotkeyHandlers): void {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.repeat || event.isComposing) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target)) return;
      if (document.querySelector('[aria-modal="true"]') !== null) return;
      if (event.key === '?') {
        event.preventDefault();
        ref.current.onHelp?.();
        return;
      }
      if (event.key === 'n') {
        if (ref.current.inFlight === true) return;
        ref.current.onAdvance?.();
        return;
      }
      if (event.key === 'r') {
        if (ref.current.inFlight === true) return;
        ref.current.onRest?.();
        return;
      }
      const tab = trayTabForKey(event.key.toLowerCase());
      if (tab !== undefined) ref.current.onTray?.(tab);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
