/** Preserves operator-review evidence without changing farm net worth or outcomes. */
import type { ExploitEvidence, FarmState } from './state/types.ts';

/** Structured exploit evidence input exchanged between evidence callers. */
export interface ExploitEvidenceInput {
  readonly code: string;
  readonly sourceEventId?: string;
  readonly yearIndex?: number;
  readonly day?: number;
  readonly detail: string;
}

// @lat: [[engine-support#Engine support utilities#Advisories and evidence]]
/** Records suspected exploit evidence as an immutable, non-scoring state fact. */
export function recordExploitEvidence(
  state: FarmState,
  input: ExploitEvidenceInput,
): FarmState {
  const evidence: ExploitEvidence = {
    code: input.code,
    ...(input.sourceEventId === undefined
      ? {}
      : { sourceEventId: input.sourceEventId }),
    yearIndex: input.yearIndex ?? state.clock.yearIndex,
    day: input.day ?? state.clock.day,
    detail: input.detail,
  };
  return {
    ...state,
    evidence: {
      ...(state.evidence ?? {}),
      exploitEvidence: [...(state.evidence?.exploitEvidence ?? []), evidence],
    },
  };
}

/** Shared preserve exploit evidence constant used across evidence calculations. */
export const preserveExploitEvidence = recordExploitEvidence;
/** Shared add exploit evidence constant used across evidence calculations. */
export const addExploitEvidence = recordExploitEvidence;

/** Detection-rule facts scanned from immutable state; never pertain to scoring. */
export interface ExploitDetectionRule {
  readonly code: string;
  readonly description: string;
  readonly detect: (state: FarmState) => readonly ExploitEvidenceInput[];
}

/** Ledger posting shape summarized for detection without importing engine internals. */
export interface DetectionStateView {
  readonly noticeCodes: readonly string[];
  readonly eventIds: readonly string[];
  readonly negativeCashStreakDays?: number;
}

/** Repeated grazing/selling after an insolvency notice is a known exploit pattern. */
export const EXPLOIT_DETECTION_RULES: readonly ExploitDetectionRule[] = [
  {
    code: 'EXPLOIT_POST_INSOLVENCY_ACTIVITY',
    description: 'day activities recorded after the insolvent-day notice',
    detect: (state) => {
      const insolvent = state.notices.some(
        (notice) => notice.code === 'INSOLVENT_DAY',
      );
      if (!insolvent) return [];
      const activity = state.notices.filter(
        (notice) =>
          notice.day > state.clock.day - 1 && notice.code.startsWith('EVENT_'),
      );
      if (activity.length === 0) return [];
      const first = activity[0];
      if (first === undefined) return [];
      return [
        {
          code: 'EXPLOIT_POST_INSOLVENCY_ACTIVITY',
          sourceEventId: first.id,
          detail: `${activity.length} event notices follow the insolvent-day notice`,
        },
      ];
    },
  },
  {
    code: 'EXPLOIT_DUPLICATE_EVENT',
    description: 'the same event id recorded more than once',
    detect: (state) => {
      const seen = new Map<string, number>();
      for (const event of state.events) {
        seen.set(event.id, (seen.get(event.id) ?? 0) + 1);
      }
      const duplicates = [...seen.entries()].filter(([, count]) => count > 1);
      if (duplicates.length === 0) return [];
      return duplicates.map(([eventId, count]) => ({
        code: 'EXPLOIT_DUPLICATE_EVENT',
        sourceEventId: eventId,
        detail: `event ${eventId} recorded ${count} times`,
      }));
    },
  },
];

/** Runs every detection rule and returns the matched evidence inputs. */
export function detectExploitPatterns(
  state: FarmState,
): readonly ExploitEvidenceInput[] {
  const matched: ExploitEvidenceInput[] = [];
  for (const rule of EXPLOIT_DETECTION_RULES) {
    matched.push(...rule.detect(state));
  }
  return matched;
}

/** Scans state and records every detection match as immutable evidence. */
export function recordDetectedExploits(state: FarmState): FarmState {
  const inputs = detectExploitPatterns(state);
  if (inputs.length === 0) return state;
  return inputs.reduce(
    (current, input) => recordExploitEvidence(current, input),
    state,
  );
}
