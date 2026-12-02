/** Single spec-table CLI argument parser shared by every farmbench command.
 *
 * Purpose: one argument loop for the whole CLI so a new flag convention is
 * fixed in exactly one place. Each flag owns its spec (key + value parser);
 * values can only bind to their own flag, which fixes the old `--years`
 * fall-through where any numeric value was misread as years.
 * Owner: cli/args.ts. Sync: keep the exact error strings — cli tests assert
 * several of them verbatim.
 */

/** Value parser for one flag; throws TypeError with the user-facing message. */
export interface CliFlagSpec {
  readonly flag: string;
  readonly key: string;
  readonly parse: (value: string) => string | number;
  /** Overrides `${flag} requires a value.` for missing values. */
  readonly missingMessage?: string;
}

// @lat: [[cli-and-operations#CLI and operations#Command surface]]
/** Parses flag/value pairs against the spec table.
 *
 * Throws TypeError(`Unknown ${command} option: ...`) for unknown flags and
 * TypeError(`${flag} requires a value.`) for missing values, matching the
 * historical per-command parsers.
 */
export function parseCliOptions(
  args: readonly string[],
  command: string,
  specs: readonly CliFlagSpec[],
): Record<string, string | number> {
  const byFlag = new Map(specs.map((spec) => [spec.flag, spec]));
  const values: Record<string, string | number> = {};
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === undefined) break;
    const spec = byFlag.get(argument);
    if (spec === undefined) {
      throw new TypeError(`Unknown ${command} option: ${argument}`);
    }
    if ('switch' in spec && spec.switch) {
      values[spec.key] = 1;
      continue;
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--') || value.length === 0) {
      throw new TypeError(
        spec.missingMessage ?? `${spec.flag} requires a value.`,
      );
    }
    values[spec.key] = spec.parse(value);
    index += 1;
  }
  return values;
}

/** String value with an optional maximum length. */
export function stringFlag(
  flag: string,
  key: string,
  maxLength: number,
  tooLongMessage: string,
): CliFlagSpec {
  return {
    flag,
    key,
    parse: (value) => {
      if (value.length > maxLength) throw new TypeError(tooLongMessage);
      return value;
    },
  };
}

/** Positive safe-integer value with an upper bound. */
export function intFlag(
  flag: string,
  key: string,
  min: number,
  max: number,
): CliFlagSpec {
  return {
    flag,
    key,
    parse: (value) => {
      if (!/^[0-9]+$/.test(value)) {
        throw new TypeError(`${flag} must be a positive safe integer.`);
      }
      const parsed = Number(value);
      if (!Number.isSafeInteger(parsed) || parsed < min) {
        throw new TypeError(`${flag} must be a positive safe integer.`);
      }
      if (parsed > max) {
        throw new TypeError(`${flag} must be at most ${max}.`);
      }
      return parsed;
    },
  };
}

/** Closed-vocabulary value. */
export function enumFlag(
  flag: string,
  key: string,
  values: readonly string[],
  message: string,
): CliFlagSpec {
  return {
    flag,
    key,
    parse: (value) => {
      if (!values.includes(value)) throw new TypeError(message);
      return value;
    },
  };
}

/** Repeatable string flag: values accumulate in encounter order. */
export interface RepeatableCliFlagSpec extends CliFlagSpec {
  readonly repeatable: true;
}

/** Value-less boolean switch. */
export interface SwitchCliFlagSpec extends CliFlagSpec {
  readonly switch: true;
}

/** Declares a value-less operator switch (`--example`). */
export function switchFlag(flag: string, key: string): SwitchCliFlagSpec {
  return { flag, key, switch: true, parse: () => 1 };
}

/** Repeatable string value with an optional maximum length. */
export function repeatableStringFlag(
  flag: string,
  key: string,
  maxLength: number,
  tooLongMessage: string,
): RepeatableCliFlagSpec {
  return {
    ...stringFlag(flag, key, maxLength, tooLongMessage),
    repeatable: true,
  };
}

export const REPLAY_STRICT_SPEC: SwitchCliFlagSpec = switchFlag(
  '--strict',
  'strict',
);

export const REPLAY_SPECS: readonly SwitchCliFlagSpec[] = [REPLAY_STRICT_SPEC];

export const RUN_STRICT_SPECS: readonly SwitchCliFlagSpec[] = [
  switchFlag('--spray-standing-pricing', 'sprayStandingPricingEnabled'),
  switchFlag('--strict-lod', 'strictLODEnforcementEnabled'),
  switchFlag('--shard-parity', 'shardParityCheckEnabled'),
  switchFlag('--variable-regime', 'variableRegimeEnabled'),
];

export interface ReplayOptions {
  readonly strict: boolean;
}

export function parseReplayOptions(args: readonly string[]): ReplayOptions {
  const flags = args.filter((argument) => argument.startsWith('--'));
  const parsed = parseCliOptions(flags, 'replay', REPLAY_SPECS);
  return { strict: parsed['strict'] === 1 };
}

/** Parses flags where repeatable specs collect strings instead of overwriting. */
export function parseCliOptionsCollecting(
  args: readonly string[],
  command: string,
  specs: readonly (CliFlagSpec | RepeatableCliFlagSpec | SwitchCliFlagSpec)[],
): Record<string, string | number | string[]> {
  const byFlag = new Map(specs.map((spec) => [spec.flag, spec]));
  const values: Record<string, string | number | string[]> = {};
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === undefined) break;
    const spec = byFlag.get(argument);
    if (spec === undefined) {
      throw new TypeError(`Unknown ${command} option: ${argument}`);
    }
    if ('switch' in spec && spec.switch) {
      values[spec.key] = 1;
      continue;
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--') || value.length === 0) {
      throw new TypeError(
        spec.missingMessage ?? `${spec.flag} requires a value.`,
      );
    }
    if ('repeatable' in spec && spec.repeatable) {
      const prior = values[spec.key];
      const list = Array.isArray(prior) ? prior : [];
      list.push(String(spec.parse(value)));
      values[spec.key] = list;
    } else {
      values[spec.key] = spec.parse(value);
    }
    index += 1;
  }
  return values;
}
