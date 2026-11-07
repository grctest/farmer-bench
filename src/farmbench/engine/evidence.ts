/** Preserves operator-review evidence without changing farm net worth or outcomes. */
import type { ExploitEvidence, FarmState } from './state/types.ts';

export interface ExploitEvidenceInput {
  readonly code: string;
  readonly sourceEventId?: string;
  readonly yearIndex?: number;
  readonly day?: number;
  readonly detail: string;
}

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

export const preserveExploitEvidence = recordExploitEvidence;
export const addExploitEvidence = recordExploitEvidence;
