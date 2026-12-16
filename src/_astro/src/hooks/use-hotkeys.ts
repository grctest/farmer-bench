import { useEffect, useRef } from 'react';
import { type TrayTab, trayTabForKey } from '@/game/tray-tabs';

// @lat: [[web-client#Web client#API client and state#Stores and hooks#Interaction and rendering hooks]]
export interface HotkeyHandlers {
  readonly onAdvance?: () => void;
  readonly onRest?: () => void;
  readonly onHelp?: () => void;
  readonly onTray?: (tab: TrayTab) => void;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.closest('input, textarea, select, [contenteditable="true"]') !== null
  );
}

/**
 * Single-key game shortcuts. Ignored while typing or while a modal dialog is
 * open, so `n` never advances the clock behind an open form.
 */
export function useHotkeys(handlers: HotkeyHandlers): void {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target)) return;
      if (document.querySelector('[aria-modal="true"]') !== null) return;
      if (event.key === '?') {
        event.preventDefault();
        ref.current.onHelp?.();
        return;
      }
      if (event.key === 'n') {
        ref.current.onAdvance?.();
        return;
      }
      if (event.key === 'r') {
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
