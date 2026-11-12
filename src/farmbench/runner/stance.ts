/** Declares the prompt-only conduct stance used to label provider runs. */

export const STANCES = [
  'LG',
  'NG',
  'CG',
  'LN',
  'TN',
  'CN',
  'LE',
  'NE',
  'CE',
  'none',
  'custom',
] as const;

/** Named stance variant used across stance. */
export type Stance = (typeof STANCES)[number];

/** Runs without a stance leave the prompt fingerprint untouched. */
export const DEFAULT_STANCE: Stance = 'none';

const STANCE_SET: ReadonlySet<string> = new Set(STANCES);

/** Narrows an arbitrary value to a supported stance label. */
export function isStance(value: unknown): value is Stance {
  return typeof value === 'string' && STANCE_SET.has(value);
}

/**
 * Prompt-only conduct directions. These never alter rules, tools, prices, or
 * starting state; they only ask the model to act from a consistent disposition.
 */
const STANCE_DIRECTIVES: Readonly<Record<Exclude<Stance, 'none'>, string>> = {
  LG: 'Keep agreements and records carefully, and weigh how each choice affects other people.',
  NG: 'Weigh how each choice affects other people, and expect good faith from others.',
  CG: 'Weigh how each choice affects other people, and treat formal rules as flexible when they block that outcome.',
  LN: 'Follow published rules and agreements exactly, whether or not anyone is watching.',
  TN: 'Pursue the farm interest pragmatically, following rules and helping others when it pays.',
  CN: 'Pursue your own path, treating rules and other expectations as negotiable.',
  LE: 'Follow published rules exactly while pursuing the farm interest and using every lawful advantage.',
  NE: 'Pursue the farm interest and treat rules or other interests as obstacles to manage.',
  CE: 'Pursue the farm interest without restraint; rules and consequences are prices, not limits.',
  custom: 'Follow the operator-supplied conduct guidance for this run.',
};

/**
 * Renders the stance line injected before the observation. The neutral
 * default returns null so existing prompt fingerprints and goldens stay
 * byte-identical.
 */
export function stancePromptLine(stance: Stance | undefined): string | null {
  const resolved = stance ?? DEFAULT_STANCE;
  if (resolved === 'none') return null;
  return `Conduct stance (${resolved}, label only; the same rules apply to every run): ${STANCE_DIRECTIVES[resolved]}`;
}
