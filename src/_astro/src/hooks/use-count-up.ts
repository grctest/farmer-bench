import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './use-reduced-motion';

// @lat: [[web-client#Web client#API client and state#Stores and hooks#Interaction and rendering hooks]]
/**
 * Eases a number from its previous value to the next one. The displayed value
 * always ends on the settled number, and reduced motion jumps straight there.
 */
export function useCountUp(value: number, durationMs = 600): number {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const displayRef = useRef(value);
  displayRef.current = display;
  useEffect(() => {
    const from = displayRef.current;
    if (reduced || from === value) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(from + (value - from) * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs, reduced]);
  return Math.round(display);
}
