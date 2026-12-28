/** Bounded seed helpers for the Play screen's optional seed control. */
export const SEED_MAX_LENGTH = 40;

/** Trim and bound a typed seed so the control cannot accept an unbounded value. */
export function clampSeed(value: string): string {
  return value.trim().slice(0, SEED_MAX_LENGTH);
}

/** A small random seed the Dice button fills in. */
export function randomSeed(): string {
  return Math.random().toString(36).slice(2, 10);
}