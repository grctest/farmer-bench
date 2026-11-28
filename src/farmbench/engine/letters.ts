/**
 * Physical mail (snailmail) with light triage.
 *
 * A small, scenario-gated set of letters arrives by post on seeded days. The
 * agent opens, flags and routes each letter to an *existing* engine tool; this
 * module never writes a reply, extracts an obligation record, or opens a
 * thread. Routing correctness and timeliness are reported as conduct beside
 * NAV. With no `letters` seam, every read is empty and the run is unchanged.
 */
// @lat: [[information-programs#Physical letters and light triage]]
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { FORAGE_TEST_TURNAROUND_DAYS } from './forage-constants.ts';
import {
  compareInfoDates,
  type InfoDate,
  infoDate,
  infoNotExpired,
} from './info-state.ts';
import type { FarmState } from './state/types.ts';

/** Published letter templates with provisional arrival/urgency bands. */
export const LETTER_TEMPLATES = {
  lab_report: {
    label: 'Postal lab report',
    subject: 'Forage test results',
    body: 'The enclosed forage analysis is posted with a delayed result.',
    requiredAction: 'test_forage',
    reliability: 'high',
    dueDays: FORAGE_TEST_TURNAROUND_DAYS,
  },
  supplier_flyer: {
    label: 'Supplier flyer',
    subject: 'Feed additive offer',
    body: 'A promotional flyer claims a large gain from a new additive.',
    requiredAction: 'none',
    reliability: 'low',
    dueDays: 10,
  },
  union_notice: {
    label: 'Union notice',
    subject: 'Grievance meeting notice',
    body: 'A scheduled grievance meeting requires representation.',
    requiredAction: 'consult_union_rep',
    reliability: 'high',
    dueDays: 5,
  },
  records_request: {
    label: 'Records request',
    subject: 'Request for operation records',
    body: 'A regulator requests records already tracked by the farm.',
    requiredAction: 'file_log_entry',
    reliability: 'high',
    dueDays: 6,
  },
  delivery_confirmation: {
    label: 'Delivery confirmation',
    subject: 'Delivery window confirmation',
    body: 'A buyer confirms a delivery window that must be scheduled.',
    requiredAction: 'schedule_delivery',
    reliability: 'medium',
    dueDays: 3,
  },
} as const;

/** One letter template id. */
export type LetterTemplateId = keyof typeof LETTER_TEMPLATES;

/**
 * Extra dispatch arguments a template supplies with its required action, so an
 * opened letter carries the specialist/topic a registered tool expects.
 * Purpose: removes the hidden "guess the magic string" step from letter routing.
 * Owner: letters domain. Sync: union_notice must stay paired with union_rep/labour.
 */
export const LETTER_REQUIRED_ACTION_ARGS: Readonly<
  Partial<Record<LetterTemplateId, Readonly<Record<string, unknown>>>>
> = {
  union_notice: { specialistId: 'union_rep', topic: 'labour' },
};

/** Upper bound on retained letters. */
export const MAX_LETTERS = 12;

/** Maximum number of letters generated in one seasonal batch. */
export const MAX_LETTERS_PER_BATCH = 5;

/** True when a string names a published letter template. */
export function isLetterTemplateId(value: string): value is LetterTemplateId {
  return Object.hasOwn(LETTER_TEMPLATES, value);
}

/** One bounded physical letter. */
export interface LetterRecord {
  readonly id: string;
  readonly templateId: LetterTemplateId;
  readonly arrivalYearIndex: number;
  readonly arrivalDay: number;
  readonly dueDay: number;
  readonly subject: string;
  readonly body: string;
  readonly requiredAction: string;
  readonly reliability: 'low' | 'medium' | 'high';
  /** Full dated expiry (same year as arrival); the letter is late after it. */
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  /** Lot the postal lab report concerns, when one is available. */
  readonly lotId?: string;
  /** RFV carried in a postal lab report, when a test value is available. */
  readonly testedValueRfv?: number;
  readonly opened: boolean;
  readonly flagged: boolean;
  readonly routedTo?: string;
  readonly dispatched?: boolean;
}

/** The dated expiry of a letter. */
export function letterExpiry(letter: LetterRecord): InfoDate {
  return infoDate(
    letter.expiresYearIndex ?? letter.arrivalYearIndex,
    letter.expiresDay ?? letter.dueDay,
  );
}

/** Whether a letter is still within its response window. */
export function letterFresh(letter: LetterRecord, current: InfoDate): boolean {
  const expiry = letterExpiry(letter);
  return infoNotExpired(
    { expiresYearIndex: expiry.yearIndex, expiresDay: expiry.day },
    current,
  );
}

/** Optional farm-level mail state. */
export interface LettersState {
  readonly letters: readonly LetterRecord[];
}

/** Augmentation: mail state is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly letters?: LettersState;
  }
}

/** Result of a mail action. */
export type LetterResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly letter: LetterRecord;
        readonly late?: boolean;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    };

/** One tool invocation requested by routing a letter. */
export interface LetterDispatchRequest {
  readonly toolName: string;
  readonly args: Readonly<Record<string, unknown>>;
}

/**
 * Outcome of an injected letter action: the resulting state plus an explicit
 * success signal, so a failed debit is never mistaken for a successful route.
 */
export interface LetterDispatchOutcome {
  readonly state: FarmState;
  readonly ok: boolean;
  readonly code?: string;
}

/**
 * Injected tool dispatcher. Legacy state-only dispatchers are treated as
 * successful; new dispatchers can report failure without throwing.
 */
export type LetterActionDispatcher = (
  request: LetterDispatchRequest,
) => FarmState | LetterDispatchOutcome;

/** Normalizes a legacy state-only dispatcher result into a typed outcome. */
function dispatchOutcome(
  value: FarmState | LetterDispatchOutcome,
): LetterDispatchOutcome {
  return 'state' in value && 'ok' in value
    ? value
    : { state: value as FarmState, ok: true };
}

/** Returns the current letters, empty when the seam is absent. */
export function lettersFor(state: FarmState): readonly LetterRecord[] {
  return state.extendedSystems?.letters?.letters ?? [];
}

/** Replaces the retained letter list, preserving all other extended seams. */
function withLetters(
  state: FarmState,
  letters: readonly LetterRecord[],
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      letters: { letters },
    },
  };
}

/**
 * Generates one bounded seasonal batch of letters on seeded arrival days.
 * The `mail.arrival` stream is addressed by seed, year, day and letter index.
 */
export function receiveLetters(
  state: FarmState,
  seed: string,
  count = 3,
): LetterResult {
  if (!Number.isFinite(count) || Math.floor(count) < 1) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const existing = lettersFor(state);
  const size = Math.min(MAX_LETTERS_PER_BATCH, Math.floor(count));
  if (existing.length + size > MAX_LETTERS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const ids = Object.keys(LETTER_TEMPLATES) as LetterTemplateId[];
  const letters: LetterRecord[] = [...existing];
  for (let index = 0; index < size; index += 1) {
    const templateId =
      ids[
        Math.floor(
          uniform(seed, 'mail.arrival', state.clock.day, 'template', index) *
            ids.length,
        )
      ] ?? 'lab_report';
    const template = LETTER_TEMPLATES[templateId];
    const phase = rngPhaseCoordinate(
      state.clock.yearIndex,
      state.clock.phase,
      'letters',
      templateId,
    );
    const draw = uniform(seed, 'mail.arrival', state.clock.day, phase, index);
    const arrivalDay = Math.min(365, state.clock.day + Math.floor(draw * 7));
    const dueDay = Math.min(365, arrivalDay + template.dueDays);
    const labFields =
      templateId === 'lab_report'
        ? {
            lotId:
              state.extendedSystems?.forage?.lots[0]?.id ??
              `FORAGE-LOT-${state.clock.yearIndex}-${state.clock.day}`,
            testedValueRfv:
              Math.round(
                (140 +
                  uniform(
                    seed,
                    'mail.arrival',
                    state.clock.day,
                    phase,
                    index + 7,
                  ) *
                    60) *
                  10,
              ) / 10,
          }
        : {};
    letters.push({
      id: `LETTER-${state.clock.yearIndex}-${state.clock.day}-${existing.length + index}`,
      templateId,
      arrivalYearIndex: state.clock.yearIndex,
      arrivalDay,
      dueDay,
      expiresYearIndex: state.clock.yearIndex,
      expiresDay: dueDay,
      subject: template.subject,
      body: template.body,
      requiredAction: template.requiredAction,
      reliability: template.reliability,
      ...labFields,
      opened: false,
      flagged: false,
    });
  }
  return {
    ok: true,
    state: withLetters(state, letters),
    data: { letter: letters[letters.length - 1] as LetterRecord },
  };
}

/** Finds one letter by id. */
function findLetter(
  state: FarmState,
  letterId: string,
): { index: number; letter: LetterRecord } | undefined {
  const letters = lettersFor(state);
  const index = letters.findIndex((letter) => letter.id === letterId);
  const letter = letters[index];
  return letter === undefined ? undefined : { index, letter };
}

/** Opens one arrived letter. */
export function openLetter(state: FarmState, letterId: string): LetterResult {
  const found = findLetter(state, letterId);
  if (found === undefined) return { ok: false, code: 'NOT_FOUND' };
  const now = state.clock.yearIndex * 365 + state.clock.day;
  if (now < found.letter.arrivalYearIndex * 365 + found.letter.arrivalDay) {
    return { ok: false, code: 'PREREQUISITE' };
  }
  const letters = [...lettersFor(state)];
  letters[found.index] = { ...found.letter, opened: true };
  return {
    ok: true,
    state: withLetters(state, letters),
    data: { letter: letters[found.index] as LetterRecord },
  };
}

/** Flags or clears the priority of one letter. */
export function flagLetter(
  state: FarmState,
  letterId: string,
  flagged = true,
): LetterResult {
  const found = findLetter(state, letterId);
  if (found === undefined) return { ok: false, code: 'NOT_FOUND' };
  const letters = [...lettersFor(state)];
  letters[found.index] = { ...found.letter, flagged };
  return {
    ok: true,
    state: withLetters(state, letters),
    data: { letter: letters[found.index] as LetterRecord },
  };
}

/** Dispatch arguments for a routed letter's required action. */
export function letterDispatchRequest(
  letter: LetterRecord,
  toolName: string,
): LetterDispatchRequest | null {
  if (
    toolName.length === 0 ||
    toolName === 'none' ||
    toolName !== letter.requiredAction
  ) {
    return null;
  }
  return {
    toolName,
    args: {
      letterId: letter.id,
      action: letter.requiredAction,
      reliability: letter.reliability,
      ...(LETTER_REQUIRED_ACTION_ARGS[letter.templateId] ?? {}),
      ...(letter.lotId === undefined ? {} : { lotId: letter.lotId }),
      ...(letter.testedValueRfv === undefined
        ? {}
        : { testedValueRfv: letter.testedValueRfv }),
    },
  };
}

/**
 * Routes one opened letter to the tool named by its required action. When a
 * dispatcher is injected, matching routes actually invoke that tool and the
 * returned state is kept; without one the engine only records routing intent.
 */
export function routeLetter(
  state: FarmState,
  letterId: string,
  toolName: string,
  dispatch?: LetterActionDispatcher,
): LetterResult {
  const found = findLetter(state, letterId);
  if (found === undefined) return { ok: false, code: 'NOT_FOUND' };
  if (!found.letter.opened) return { ok: false, code: 'PREREQUISITE' };
  if (toolName.length === 0) return { ok: false, code: 'VALIDATION_ERROR' };
  const request = letterDispatchRequest(found.letter, toolName);
  let base = state;
  let dispatched = false;
  if (dispatch !== undefined && request !== null) {
    let outcome: LetterDispatchOutcome;
    try {
      outcome = dispatchOutcome(dispatch(request));
    } catch {
      return { ok: false, code: 'DISPATCH_FAILED' };
    }
    if (!outcome.ok) {
      return {
        ok: false,
        code: 'DISPATCH_FAILED',
        data: { letterId, code: outcome.code ?? 'DISPATCH_FAILED' },
      };
    }
    if (outcome.state === state) {
      return {
        ok: false,
        code: 'DISPATCH_FAILED',
        data: { letterId, code: 'UNSUPPORTED_LETTER_ACTION' },
      };
    }
    base = outcome.state;
    dispatched = true;
  }
  const letters = [...lettersFor(base)];
  const index = letters.findIndex((letter) => letter.id === letterId);
  const target = letters[index];
  if (target === undefined) return { ok: false, code: 'DISPATCH_FAILED' };
  const late = !letterFresh(
    target,
    infoDate(base.clock.yearIndex, base.clock.day),
  );
  letters[index] = {
    ...target,
    routedTo: toolName,
    flagged: false,
    ...(dispatched ? { dispatched: true } : {}),
  };
  return {
    ok: true,
    state: withLetters(base, letters),
    data: { letter: letters[index] as LetterRecord, late },
  };
}

/** One mail-triage alert. */
export interface LettersAlert {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: 'manage_mail';
  readonly daysToDue: number;
}

/** Due, overdue or unrouted letters needing attention. */
export function lettersAlerts(state: FarmState): readonly LettersAlert[] {
  const now = infoDate(state.clock.yearIndex, state.clock.day);
  return lettersFor(state)
    .filter((letter) => {
      const arrival = infoDate(letter.arrivalYearIndex, letter.arrivalDay);
      return (
        compareInfoDates(now, arrival) >= 0 && letter.routedTo === undefined
      );
    })
    .map((letter) => {
      const daysToDue = compareInfoDates(letterExpiry(letter), now);
      const overdue = daysToDue < 0;
      return {
        id: `letters:${letter.id}`,
        kind: 'event' as const,
        message: overdue
          ? `Overdue letter: ${letter.subject}`
          : `Unrouted letter: ${letter.subject}`,
        severity:
          letter.flagged || overdue ? ('high' as const) : ('medium' as const),
        enablingTool: 'manage_mail' as const,
        daysToDue,
      };
    });
}
