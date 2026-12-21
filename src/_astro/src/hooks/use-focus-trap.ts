import { useEffect, useRef } from 'react';
import { useReducedMotion } from './use-reduced-motion';

// @lat: [[web-client#Web client#API client and state#Stores and hooks#Interaction and rendering hooks]]
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useFocusTrap<T extends HTMLElement>(
  active: boolean,
  /**
   * Called when Escape is pressed inside the trapped surface. Kept in a ref
   * so a fresh callback each render does not re-run the trap and steal focus.
   */
  onEscape?: () => void,
) {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;
  useEffect(() => {
    if (!active || ref.current === null) return;
    const container = ref.current;
    /** Focus lands on its final target immediately when motion is reduced. */
    const placeFocus = (element: HTMLElement): void => {
      element.focus();
      element.scrollIntoView({
        block: 'nearest',
        behavior: reduced ? 'instant' : 'auto',
      });
    };
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const focusable = (): HTMLElement[] =>
      [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (element) => element.offsetParent !== null,
      );
    const focusInside = (): void => {
      const list = focusable();
      const first = list[0];
      if (first !== undefined) {
        placeFocus(first);
        return;
      }
      // A dialog with no controls still owns focus, so Tab cannot escape it.
      if (!container.hasAttribute('tabindex')) {
        container.setAttribute('tabindex', '-1');
      }
      placeFocus(container);
    };
    focusInside();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        const close = escapeRef.current;
        if (close !== undefined) {
          event.preventDefault();
          close();
        }
        return;
      }
      if (event.key !== 'Tab') return;
      const list = focusable();
      if (list.length === 0) {
        event.preventDefault();
        focusInside();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      if (first === undefined || last === undefined) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        placeFocus(last);
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        placeFocus(first);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [active, reduced]);
  return ref;
}
