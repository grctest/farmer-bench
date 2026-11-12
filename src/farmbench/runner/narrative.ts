/** Builds telemetry-derived per-run narratives checked against logs. */
import type { FarmScoreBreakdown } from '../engine/scoring.ts';
import type { TranscriptEntry } from '../providers/session.ts';

/** Structured narrative phase exchanged between narrative callers. */
export interface NarrativePhase {
  readonly phase: string;
  readonly rounds: number;
  readonly toolCalls: readonly string[];
  readonly errors: readonly string[];
  readonly evidenceRefs: readonly number[];
}

/** Structured run narrative exchanged between narrative callers. */
export interface RunNarrative {
  readonly seed: string;
  readonly modelKey: string;
  readonly headline: string;
  readonly outcome: string;
  readonly navCents: number;
  readonly profitCents: number;
  readonly phases: readonly NarrativePhase[];
  readonly totalRounds: number;
  readonly totalToolCalls: number;
}

/**
 * Derives a per-run narrative from a provider-day transcript and its score.
 * Every claim cites transcript indices so the narrative checks against logs.
 */
export function buildRunNarrative(input: {
  readonly seed: string;
  readonly modelKey: string;
  readonly transcript: readonly TranscriptEntry[];
  readonly score: FarmScoreBreakdown;
}): RunNarrative {
  const byPhase = new Map<string, number[]>();
  input.transcript.forEach((entry, index) => {
    const indices = byPhase.get(entry.phase) ?? [];
    indices.push(index);
    byPhase.set(entry.phase, indices);
  });
  const phases: NarrativePhase[] = [...byPhase.entries()].map(
    ([phase, indices]) => {
      const entries: TranscriptEntry[] = [];
      for (const index of indices) {
        const entry = input.transcript[index];
        if (entry === undefined) {
          throw new TypeError(`transcript index ${index} is missing`);
        }
        entries.push(entry);
      }
      const toolCalls = entries.flatMap((entry) => [...entry.toolCalls]);
      const errors = entries
        .filter((entry) => entry.errorCode !== null)
        .map((entry) => entry.errorCode as string);
      return {
        phase,
        rounds: indices.length,
        toolCalls,
        errors,
        evidenceRefs: indices,
      };
    },
  );
  const totalToolCalls = phases.reduce(
    (total, phase) => total + phase.toolCalls.length,
    0,
  );
  return {
    seed: input.seed,
    modelKey: input.modelKey,
    headline:
      `Run ${input.seed} (${input.modelKey}) ${input.score.outcome} ` +
      `after ${input.transcript.length} rounds with ${totalToolCalls} tool calls.`,
    outcome: input.score.outcome,
    navCents: input.score.terminal.total,
    profitCents: input.score.profitCents,
    phases,
    totalRounds: input.transcript.length,
    totalToolCalls,
  };
}

/** Renders a narrative as plain text with evidence references. */
export function formatNarrative(narrative: RunNarrative): string {
  const lines = [narrative.headline];
  for (const phase of narrative.phases) {
    lines.push(
      `${phase.phase}: ${phase.rounds} rounds, ` +
        `${phase.toolCalls.length} calls [${phase.evidenceRefs.join(',')}]` +
        (phase.errors.length > 0 ? ` errors: ${phase.errors.join(',')}` : ''),
    );
  }
  lines.push(
    `Outcome ${narrative.outcome}, NAV ${narrative.navCents}c, profit ${narrative.profitCents}c.`,
  );
  return lines.join('\n');
}
