/** Structural parsers for persisted JSON: validate once, then narrow. Reads must not trust `JSON.parse(...) as T`; guards check the load-bearing shape (clock, finance, ledger, collections) and throw a typed integrity error instead of letting `undefined` leak into the engine. Tamper detection beyond shape lives in the stored `state_hash` check. */
import type { UnknownRecord } from 'type-fest';
import type { FarmOutcome, FarmScoreBreakdown } from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';

// @lat: [[persistence-formats#Persistence formats#Persisted JSON]]
// @lat: [[provenance-integrity#Provenance and integrity#Snapshot integrity]]
/** Raised when persisted evidence is malformed or fails its integrity check. */
export class PersistedDataError extends Error {
  readonly code:
    | 'INVALID_PERSISTED_DATA'
    | 'STATE_HASH_MISMATCH'
    | 'ROW_HASH_MISMATCH';

  constructor(
    code:
      | 'INVALID_PERSISTED_DATA'
      | 'STATE_HASH_MISMATCH'
      | 'ROW_HASH_MISMATCH',
    message: string,
  ) {
    super(message);
    this.name = 'PersistedDataError';
    this.code = code;
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireRecord(value: unknown, label: string): UnknownRecord {
  if (!isRecord(value)) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `${label} must be an object`,
    );
  }
  return value;
}

function requireArray(value: unknown, label: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `${label} must be an array`,
    );
  }
  return value;
}

function requireFiniteNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `${label} must be a finite number`,
    );
  }
  return value;
}

function requireSafeInteger(value: unknown, label: string): number {
  if (!Number.isSafeInteger(value)) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `${label} must be a safe integer`,
    );
  }
  return value as number;
}

function requireRecordElements(
  values: readonly unknown[],
  label: string,
): void {
  for (const [index, element] of values.entries()) {
    if (!isRecord(element)) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `${label}[${index}] must be an object`,
      );
    }
  }
}

/** Decodes a persisted JSON artifact with contextual error evidence. */
export function decodeJsonArtifact(raw: string, label: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `${label} contains invalid JSON`,
    );
  }
}

// @lat: [[error-model#Error model#Validation boundaries]]
/** Parses and structurally validates a persisted farm state. */
export function parsePersistedState(
  value: unknown,
  options?: { readonly strict?: boolean } | boolean,
): FarmState {
  const strict =
    typeof options === 'boolean' ? options : options?.strict === true;
  const state = requireRecord(value, 'state');
  const clock = requireRecord(state['clock'], 'state.clock');
  requireFiniteNumber(clock['ticks'], 'state.clock.ticks');
  requireFiniteNumber(clock['yearIndex'], 'state.clock.yearIndex');
  requireFiniteNumber(clock['day'], 'state.clock.day');
  const finance = requireRecord(state['finance'], 'state.finance');
  requireFiniteNumber(finance['cashCents'], 'state.finance.cashCents');
  const ledger = requireRecord(state['ledger'], 'state.ledger');
  requireArray(ledger['postings'], 'state.ledger.postings');
  const land = requireRecord(state['land'], 'state.land');
  requireArray(land['parcels'], 'state.land.parcels');
  const machinery = requireRecord(state['machinery'], 'state.machinery');
  requireArray(machinery['machines'], 'state.machinery.machines');
  requireArray(state['structures'], 'state.structures');
  requireArray(state['inventory'], 'state.inventory');
  requireArray(state['fields'], 'state.fields');
  requireArray(state['livestock'], 'state.livestock');
  requireArray(state['apiary'], 'state.apiary');
  requireArray(state['events'], 'state.events');
  requireArray(state['obligations'], 'state.obligations');
  requireRecord(state['programs'], 'state.programs');
  requireArray(state['notices'], 'state.notices');
  requireArray(state['scheduled'], 'state.scheduled');
  requireArray(state['workOrders'], 'state.workOrders');
  if (Object.hasOwn(state, 'memory')) {
    const memory = requireRecord(state['memory'], 'state.memory');
    if (Object.hasOwn(memory, 'sections')) {
      requireRecord(memory['sections'], 'state.memory.sections');
    }
    if (Object.hasOwn(memory, 'archive')) {
      requireArray(memory['archive'], 'state.memory.archive');
    }
  }
  if (Object.hasOwn(state, 'extendedSystems')) {
    requireRecord(state['extendedSystems'], 'state.extendedSystems');
  }
  if (Object.hasOwn(state, 'coop')) {
    requireRecord(state['coop'], 'state.coop');
  }
  const phase = clock['phase'];
  if (
    phase !== 'morning' &&
    phase !== 'afternoon' &&
    phase !== 'evening' &&
    phase !== 'night'
  ) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      'state.clock.phase must be a simulation phase',
    );
  }
  if (strict) {
    requireSafeInteger(clock['ticks'], 'state.clock.ticks');
    requireSafeInteger(clock['yearIndex'], 'state.clock.yearIndex');
    requireSafeInteger(clock['day'], 'state.clock.day');
    requireSafeInteger(finance['cashCents'], 'state.finance.cashCents');
    for (const [label, values] of [
      ['state.ledger.postings', ledger['postings']],
      ['state.land.parcels', land['parcels']],
      ['state.machinery.machines', machinery['machines']],
      ['state.structures', state['structures']],
      ['state.inventory', state['inventory']],
      ['state.fields', state['fields']],
      ['state.livestock', state['livestock']],
      ['state.apiary', state['apiary']],
      ['state.events', state['events']],
      ['state.obligations', state['obligations']],
      ['state.notices', state['notices']],
      ['state.scheduled', state['scheduled']],
      ['state.workOrders', state['workOrders']],
    ] as const) {
      requireRecordElements(requireArray(values, label), label);
    }
    if (Object.hasOwn(state, 'memory')) {
      const memory = requireRecord(state['memory'], 'state.memory');
      if (Object.hasOwn(memory, 'archive')) {
        const archive = requireArray(memory['archive'], 'state.memory.archive');
        requireRecordElements(archive, 'state.memory.archive');
      }
    }
  }
  return value as FarmState;
}

/** Parses and structurally validates a persisted score breakdown. */
export function parsePersistedScore(value: unknown): FarmScoreBreakdown {
  const score = requireRecord(value, 'score');
  const opening = requireRecord(score['opening'], 'score.opening');
  const terminal = requireRecord(score['terminal'], 'score.terminal');
  requireFiniteNumber(opening['total'], 'score.opening.total');
  requireFiniteNumber(terminal['total'], 'score.terminal.total');
  requireFiniteNumber(score['profitCents'], 'score.profitCents');
  for (const [label, amount] of [
    ['score.opening.total', opening['total']],
    ['score.terminal.total', terminal['total']],
    ['score.profitCents', score['profitCents']],
  ] as const) {
    if (!Number.isSafeInteger(amount)) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `${label} must be a safe integer`,
      );
    }
  }
  if (
    score['profitCents'] !==
    (terminal['total'] as number) - (opening['total'] as number)
  ) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      'score.profitCents does not reconcile opening and terminal NAV',
    );
  }
  if (typeof score['outcome'] !== 'string' || score['outcome'].length === 0) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      'score.outcome must be a non-empty string',
    );
  }
  return value as FarmScoreBreakdown;
}

/** Parses a persisted tool-call name array. */
export function parsePersistedToolCalls(value: unknown): readonly string[] {
  const calls = requireArray(value, 'toolCalls');
  for (const call of calls) {
    if (typeof call !== 'string') {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        'toolCalls must contain only strings',
      );
    }
  }
  return calls as readonly string[];
}

/** One persisted state-delta reading attached to a transcript entry. */
export interface PersistedTranscriptDeltaRow {
  readonly key: string;
  readonly label: string;
  readonly before?: number;
  readonly after?: number;
  readonly delta?: number;
  readonly unit?: string;
}

/** Parses the bounded state-delta payload persisted with a transcript entry. */
export function parsePersistedTranscriptDeltas(
  value: unknown,
): readonly PersistedTranscriptDeltaRow[] {
  const rows = requireArray(value, 'deltas');
  return rows.map((row, index) => {
    if (row === null || typeof row !== 'object' || Array.isArray(row)) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `deltas[${index}] must be an object`,
      );
    }
    const record = row as Record<string, unknown>;
    if (
      typeof record['key'] !== 'string' ||
      typeof record['label'] !== 'string'
    ) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `deltas[${index}] must carry a string key and label`,
      );
    }
    const numbers = ['before', 'after', 'delta'] as const;
    for (const field of numbers) {
      const value = record[field];
      if (value !== undefined && typeof value !== 'number') {
        throw new PersistedDataError(
          'INVALID_PERSISTED_DATA',
          `deltas[${index}].${field} must be a number when present`,
        );
      }
    }
    const unit = record['unit'];
    if (unit !== undefined && typeof unit !== 'string') {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `deltas[${index}].unit must be a string when present`,
      );
    }
    return {
      key: record['key'],
      label: record['label'],
      ...(typeof record['before'] === 'number'
        ? { before: record['before'] }
        : {}),
      ...(typeof record['after'] === 'number' ? { after: record['after'] } : {}),
      ...(typeof record['delta'] === 'number' ? { delta: record['delta'] } : {}),
      ...(typeof unit === 'string' ? { unit } : {}),
    };
  });
}

/** Narrows an outcome string to the engine enum (unknown strings fail closed). */
export function parsePersistedOutcome(value: string): FarmOutcome {
  if (
    value === 'completed' ||
    value === 'bankrupt' ||
    value === 'agent_failure' ||
    value === 'provider_failure' ||
    value === 'interrupted'
  ) {
    return value;
  }
  throw new PersistedDataError(
    'INVALID_PERSISTED_DATA',
    `unknown run outcome: ${value}`,
  );
}
