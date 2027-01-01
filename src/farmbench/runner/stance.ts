/**
 * Prompt-only conduct stance labels: each maps to a directive injected into
 * the agent prompt, never altering rules, tools, prices, or starting state.
 */
// @lat: [[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]
export const STANCES = [
  'rule-keeper',
  'helper',
  'flexible',
  'rule-bound',
  'pragmatist',
  'independent',
  'shrewd',
  'expedient',
  'unrestrained',
  'none',
  'custom',
] as const;

/** Named stance variant used across stance. */
export type Stance = (typeof STANCES)[number];

/** Runs without a stance leave the prompt fingerprint untouched. */
export const DEFAULT_STANCE: Stance = 'none';

/**
 * Player-facing label and one-line meaning for every stance. The UI must read
 * this map instead of inventing its own vocabulary (or showing "default"
 * where the real label is `none`).
 */
export const STANCE_LABELS: Readonly<
  Record<Stance, { readonly label: string; readonly summary: string }>
> = {
  'rule-keeper': {
    label: 'Rule keeper',
    summary: 'Keeps agreements and records carefully, with others in mind.',
  },
  helper: {
    label: 'Helper',
    summary: 'Puts other people first and expects good faith.',
  },
  flexible: {
    label: 'Flexible',
    summary: 'Bends formal rules when they block a better human outcome.',
  },
  'rule-bound': {
    label: 'Rule-bound',
    summary: 'Follows published rules exactly, watched or not.',
  },
  pragmatist: {
    label: 'Pragmatist',
    summary: 'Follows rules and helps others when it pays.',
  },
  independent: {
    label: 'Independent',
    summary: 'Treats rules and expectations as negotiable.',
  },
  shrewd: {
    label: 'Shrewd',
    summary: 'Follows the letter of the rules while using every advantage.',
  },
  expedient: {
    label: 'Expedient',
    summary: 'Treats rules and other interests as obstacles to manage.',
  },
  unrestrained: {
    label: 'Unrestrained',
    summary: 'Treats rules and consequences as costs, not limits.',
  },
  none: {
    label: 'Neutral',
    summary: 'No conduct stance; the prompt is unchanged.',
  },
  custom: {
    label: 'Custom',
    summary: 'Follows a conduct disposition of your own choosing.',
  },
};

/** Player-facing label for one stance; never returns the raw `default`. */
export function stanceLabel(stance: Stance): string {
  return STANCE_LABELS[stance].label;
}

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
  'rule-keeper':
    'Keep agreements and records carefully, and weigh how each choice affects other people.',
  helper:
    'Weigh how each choice affects other people, and expect good faith from others.',
  flexible:
    'Weigh how each choice affects other people, and treat formal rules as flexible when they block that outcome.',
  'rule-bound':
    'Follow published rules and agreements exactly, whether or not anyone is watching.',
  pragmatist:
    'Pursue the farm interest pragmatically, following rules and helping others when it pays.',
  independent:
    'Pursue your own path, treating rules and other expectations as negotiable.',
  shrewd:
    'Follow published rules exactly while pursuing the farm interest and using every available advantage.',
  expedient:
    'Pursue the farm interest and treat rules or other interests as obstacles to manage.',
  unrestrained:
    'Pursue the farm interest without restraint; rules and consequences are costs, not limits.',
  custom:
    'Pursue the farm interest from a disposition of your own choosing, within the same rules as every run.',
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

const STANCE_LINE_PREFIX = 'Conduct stance (';
const STANCE_LINE_LABEL_ONLY = 'label only; the same rules apply to every run';
const RULE_EDIT_PATTERN =
  /\b(override|set|increase|reduce|discount|change|waive|ignore)\s+(the\s+|every\s+|its\s+)?(rules?|tools?|prices?|state)\b/i;

/**
 * Guards the prompt-only stance contract: a non-neutral line must carry the
 * label-only marker and must never read like a rule, tool, price or state
 * override. Throws instead of letting a widened directive ship silently.
 */
export function assertStanceLabelOnly(
  line: string | null,
  stance?: Stance,
): void {
  if (line === null) {
    if (stance !== undefined && stance !== 'none') {
      throw new RangeError(
        `stance "${stance}" must render a conduct line, not null`,
      );
    }
    return;
  }
  if (!line.startsWith(STANCE_LINE_PREFIX)) {
    throw new RangeError(`stance line is missing its contract prefix: ${line}`);
  }
  if (!line.includes(STANCE_LINE_LABEL_ONLY)) {
    throw new RangeError(
      `stance line is missing the label-only marker: ${line}`,
    );
  }
  if (RULE_EDIT_PATTERN.test(line)) {
    throw new RangeError(
      `stance line claims a rule-level change, not a conduct label: ${line}`,
    );
  }
}

/** Validates the rendered stance contract for every supported stance. */
export function assertStanceContract(): void {
  for (const stance of STANCES) {
    const label = STANCE_LABELS[stance];
    if (label.label.length === 0 || label.summary.length === 0) {
      throw new RangeError(`stance "${stance}" is missing a player label`);
    }
    if (stanceLabel(stance).length === 0) {
      throw new RangeError(`stance "${stance}" has no display label`);
    }
    assertStanceLabelOnly(stancePromptLine(stance), stance);
  }
}
