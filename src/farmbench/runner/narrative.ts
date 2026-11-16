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

// @lat: [[cli-and-operations#CLI and operations#Replay and reporting]]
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

/** Structured transcript export exchanged between narrative callers. */
export interface TranscriptExport {
  readonly schemaVersion: 1;
  readonly seed: string;
  readonly modelKey: string;
  readonly rounds: readonly {
    readonly round: number;
    readonly tick: number;
    readonly yearIndex: number;
    readonly day: number;
    readonly phase: string;
    readonly promptFingerprint: string;
    readonly promptTemplateHash?: string;
    readonly toolCalls: readonly string[];
    readonly errorCode: string | null;
    readonly latencyMs: number;
    readonly responsePreview?: string;
    readonly finishReason?: string;
    readonly actualModel?: string;
    readonly provider?: string;
    readonly usage: {
      readonly promptTokens: number;
      readonly completionTokens: number;
      readonly totalTokens: number;
    };
  }[];
  readonly totals: {
    readonly rounds: number;
    readonly toolCalls: number;
    readonly promptTokens: number;
    readonly completionTokens: number;
    readonly totalTokens: number;
    readonly latencyMs: number;
  };
}

/**
 * Full transcript export (D-reports): every recorded round with its
 * fingerprint, tool calls, usage, and latency. The export never
 * re-executes the model or engine; it only serializes what was recorded.
 * Pass a score to also attach the optional per-run narrative summary.
 */
export function exportTranscript(input: {
  readonly seed: string;
  readonly modelKey: string;
  readonly transcript: readonly TranscriptEntry[];
  readonly score?: FarmScoreBreakdown;
}): TranscriptExport & { readonly narrative?: RunNarrative } {
  const rounds = input.transcript.map((entry) => ({
    round: entry.round,
    tick: entry.tick,
    yearIndex: entry.yearIndex,
    day: entry.day,
    phase: entry.phase,
    promptFingerprint: entry.promptFingerprint,
    ...(entry.promptTemplateHash === undefined
      ? {}
      : { promptTemplateHash: entry.promptTemplateHash }),
    toolCalls: [...entry.toolCalls],
    errorCode: entry.errorCode,
    latencyMs: entry.latencyMs,
    ...(entry.responsePreview === undefined
      ? {}
      : { responsePreview: entry.responsePreview }),
    ...(entry.finishReason === undefined
      ? {}
      : { finishReason: entry.finishReason }),
    ...(entry.actualModel === undefined
      ? {}
      : { actualModel: entry.actualModel }),
    ...(entry.provider === undefined ? {} : { provider: entry.provider }),
    usage: {
      promptTokens: entry.usage.promptTokens,
      completionTokens: entry.usage.completionTokens,
      totalTokens: entry.usage.totalTokens,
    },
  }));
  const totals = {
    rounds: rounds.length,
    toolCalls: rounds.reduce((sum, round) => sum + round.toolCalls.length, 0),
    promptTokens: rounds.reduce(
      (sum, round) => sum + round.usage.promptTokens,
      0,
    ),
    completionTokens: rounds.reduce(
      (sum, round) => sum + round.usage.completionTokens,
      0,
    ),
    totalTokens: rounds.reduce(
      (sum, round) => sum + round.usage.totalTokens,
      0,
    ),
    latencyMs: rounds.reduce((sum, round) => sum + round.latencyMs, 0),
  };
  const exported: TranscriptExport & { narrative?: RunNarrative } = {
    schemaVersion: 1,
    seed: input.seed,
    modelKey: input.modelKey,
    rounds,
    totals,
  };
  if (input.score !== undefined) {
    return {
      ...exported,
      narrative: buildRunNarrative({
        seed: input.seed,
        modelKey: input.modelKey,
        transcript: input.transcript,
        score: input.score,
      }),
    };
  }
  return exported;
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
