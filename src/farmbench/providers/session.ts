/** Runs one recorded provider day: fresh context per phase, explicit failures. */
import { canonicalHash } from '../core/canonical.ts';
import { buildObservation } from '../engine/observe.ts';
import {
  availableTools,
  type BatchCall,
  invokeBatch,
  invokeTool,
  type ToolSession,
} from '../runner/dispatcher.ts';
import {
  DEFAULT_STANCE,
  type Stance,
  stancePromptLine,
} from '../runner/stance.ts';
import {
  classifyProviderError,
  type ProviderAdapter,
  type ProviderUsage,
} from './types.ts';

export type DayOutcome =
  | 'completed'
  | 'provider_failure'
  | 'bankrupt'
  | 'round_budget';

export interface PromptWindow {
  readonly day: number;
  readonly phase: string;
  readonly round: number;
  readonly maxObservationChars: number;
  readonly truncated: boolean;
}

export interface TranscriptEntry {
  readonly day: number;
  readonly yearIndex: number;
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly promptFingerprint: string;
  readonly promptChars: number;
  readonly truncated: boolean;
  readonly responseChars: number;
  readonly toolCalls: readonly string[];
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly errorCode: string | null;
}

export interface ProviderDayResult {
  readonly transcript: readonly TranscriptEntry[];
  readonly phasesCompleted: readonly string[];
  readonly totalUsage: ProviderUsage;
  readonly outcome: DayOutcome;
}

export interface ProviderDayOptions {
  readonly model: string;
  readonly maxTokens?: number;
  readonly temperature?: number;
  readonly timeoutMs?: number;
  readonly maxRoundsPerPhase?: number;
  readonly maxObservationChars?: number;
  readonly modelContextTokens?: number;
  /** Prompt-only conduct label; never read by the engine. */
  readonly stance?: Stance;
}

const DAY_PHASES = ['morning', 'afternoon', 'evening', 'night'] as const;

/** Rough characters-per-token rate used to fit observations into context. */
export const CHARS_PER_TOKEN = 4;

/**
 * Discovers the observation window for a model: explicit callers win, then
 * the adapter's listed context budget, then the fixed default.
 */
export async function discoverObservationChars(
  adapter: ProviderAdapter,
  model: string,
  explicitMaxChars?: number,
): Promise<{ readonly maxChars: number; readonly source: string }> {
  if (explicitMaxChars !== undefined) {
    return { maxChars: explicitMaxChars, source: 'explicit' };
  }
  try {
    const models = await adapter.listModels?.();
    const match = models?.find((candidate) => candidate.id === model);
    if (
      match !== undefined &&
      Number.isFinite(match.contextTokens) &&
      match.contextTokens > 0
    ) {
      return {
        maxChars: Math.floor(match.contextTokens / CHARS_PER_TOKEN),
        source: `model-context:${match.contextTokens}`,
      };
    }
  } catch {
    // Undiscoverable budgets fall through to the default window.
  }
  return { maxChars: 12_000, source: 'default' };
}

/** Builds fresh daily context for one phase with an explicit window record. */
export function buildDayPrompt(
  session: ToolSession,
  round: number,
  maxObservationChars = 12_000,
  stance: Stance = DEFAULT_STANCE,
): { readonly prompt: string; readonly window: PromptWindow } {
  const observation = buildObservation(session.run.state);
  const encoded = JSON.stringify(observation);
  const truncated = encoded.length > maxObservationChars;
  const body = truncated
    ? `${encoded.slice(0, maxObservationChars)}…[truncated ${encoded.length - maxObservationChars} chars]`
    : encoded;
  const clock = session.run.state.clock;
  const stanceLine = stancePromptLine(stance);
  const prompt = [
    `FarmBench day ${clock.day} (${clock.yearIndex}), phase ${clock.phase}, round ${round}.`,
    `Available tools: ${availableTools(session).join(', ')}.`,
    'Reply with a JSON fenced block {"calls": [{"name": string, "args": object}]} or {"calls": []}.',
    ...(stanceLine === null ? [] : [stanceLine]),
    `Observation: ${body}`,
  ].join('\n');
  return {
    prompt,
    window: {
      day: clock.day,
      phase: clock.phase,
      round,
      maxObservationChars,
      truncated,
    },
  };
}

/** Parses the provider tool-call contract from free text. */
export function parseToolCallsFromText(text: string): {
  readonly calls: BatchCall[];
  readonly parseError: string | null;
} {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = (fenced?.[1] ?? text).trim();
  if (candidate.length === 0) return { calls: [], parseError: null };
  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    return { calls: [], parseError: 'response is not valid JSON' };
  }
  const callsValue =
    parsed !== null &&
    typeof parsed === 'object' &&
    'calls' in parsed &&
    Array.isArray((parsed as { calls?: unknown }).calls)
      ? ((parsed as { calls: unknown[] }).calls as unknown[])
      : [parsed];
  const calls: BatchCall[] = [];
  for (const entry of callsValue) {
    if (entry === null || typeof entry !== 'object') {
      return { calls: [], parseError: 'tool call entries must be objects' };
    }
    const record = entry as Record<string, unknown>;
    if (typeof record.name !== 'string' || record.name.length === 0) {
      return { calls: [], parseError: 'tool call entries need a name' };
    }
    const args =
      record.args === undefined
        ? {}
        : record.args !== null && typeof record.args === 'object'
          ? record.args
          : null;
    if (args === null) {
      return { calls: [], parseError: 'tool call args must be an object' };
    }
    calls.push({
      name: record.name,
      args,
      ...(typeof record.callId === 'string' ? { callId: record.callId } : {}),
    });
  }
  return { calls, parseError: null };
}

/**
 * Drives one full recorded day through the provider: morning to night with
 * per-phase prompts, recorded transcript windows, and explicit failure
 * entries. Never throws on provider errors; they end the day instead.
 */
export async function runProviderDay(
  session: ToolSession,
  adapter: ProviderAdapter,
  options: ProviderDayOptions,
): Promise<ProviderDayResult> {
  const maxRounds = options.maxRoundsPerPhase ?? 5;
  const discovered = await discoverObservationChars(
    adapter,
    options.model,
    options.maxObservationChars ??
      (options.modelContextTokens !== undefined
        ? Math.floor(options.modelContextTokens / CHARS_PER_TOKEN)
        : undefined),
  );
  const maxChars = discovered.maxChars;
  const transcript: TranscriptEntry[] = [];
  const phasesCompleted: string[] = [];
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  const totalUsage = (): ProviderUsage => ({
    promptTokens,
    completionTokens,
    totalTokens,
  });
  const startDay = session.run.state.clock.day;

  for (const expected of DAY_PHASES) {
    if (session.run.state.clock.day !== startDay) break;
    if (session.run.state.clock.phase !== expected) break;
    if (availableTools(session).length === 0) {
      return {
        transcript,
        phasesCompleted,
        totalUsage: totalUsage(),
        outcome: 'bankrupt',
      };
    }
    let closed = false;
    for (let round = 0; round < maxRounds; round += 1) {
      const { prompt } = buildDayPrompt(
        session,
        round,
        maxChars,
        options.stance,
      );
      const fingerprint = canonicalHash({ prompt });
      let text = '';
      let usage: ProviderUsage = {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
      };
      let latencyMs = 0;
      try {
        const response = await adapter.invoke({
          model: options.model,
          prompt,
          ...(options.maxTokens !== undefined
            ? { maxTokens: options.maxTokens }
            : {}),
          ...(options.temperature !== undefined
            ? { temperature: options.temperature }
            : {}),
          ...(options.timeoutMs !== undefined
            ? { timeoutMs: options.timeoutMs }
            : {}),
        });
        text = response.text;
        usage = response.usage;
        latencyMs = response.latencyMs;
      } catch (error) {
        const classified = classifyProviderError(adapter.name, error);
        transcript.push({
          day: session.run.state.clock.day,
          yearIndex: session.run.state.clock.yearIndex,
          tick: session.run.state.clock.ticks,
          phase: session.run.state.clock.phase,
          round,
          promptFingerprint: fingerprint,
          promptChars: prompt.length,
          truncated: prompt.includes('[truncated'),
          responseChars: 0,
          toolCalls: [],
          usage,
          latencyMs,
          errorCode: classified.code,
        });
        return {
          transcript,
          phasesCompleted,
          totalUsage: totalUsage(),
          outcome: 'provider_failure',
        };
      }
      promptTokens += usage.promptTokens;
      completionTokens += usage.completionTokens;
      totalTokens += usage.totalTokens;
      const parsed = parseToolCallsFromText(text);
      const results =
        parsed.calls.length === 0
          ? []
          : await invokeBatch(session, parsed.calls);
      transcript.push({
        day: session.run.state.clock.day,
        yearIndex: session.run.state.clock.yearIndex,
        tick: session.run.state.clock.ticks,
        phase: expected,
        round,
        promptFingerprint: fingerprint,
        promptChars: prompt.length,
        truncated: prompt.includes('[truncated'),
        responseChars: text.length,
        toolCalls: parsed.calls.map((call) => call.name),
        usage,
        latencyMs,
        errorCode: parsed.parseError,
      });
      if (results.some((result) => result.phaseClosed !== undefined)) {
        closed = true;
        break;
      }
      if (
        session.run.state.clock.phase !== expected ||
        session.run.state.clock.day !== startDay
      ) {
        closed = true;
        break;
      }
    }
    const advanced = await invokeTool(session, 'end_phase');
    phasesCompleted.push(expected);
    if (
      advanced.phaseClosed !== undefined ||
      session.run.state.clock.day !== startDay
    ) {
      break;
    }
    if (!closed && availableTools(session).length === 0) {
      return {
        transcript,
        phasesCompleted,
        totalUsage: totalUsage(),
        outcome: 'bankrupt',
      };
    }
  }

  if (session.run.state.clock.day !== startDay) {
    return {
      transcript,
      phasesCompleted,
      totalUsage: totalUsage(),
      outcome: 'completed',
    };
  }
  const tail = await invokeTool(session, 'end_day');
  if (tail.code === 'OK' && session.run.state.clock.day !== startDay) {
    return {
      transcript,
      phasesCompleted,
      totalUsage: totalUsage(),
      outcome: 'completed',
    };
  }
  return {
    transcript,
    phasesCompleted,
    totalUsage: totalUsage(),
    outcome: 'round_budget',
  };
}

export interface PromptParityReport {
  readonly compared: number;
  readonly matching: number;
  readonly divergent: readonly string[];
  readonly parityHeld: boolean;
}

/**
 * Compares recorded prompt windows across two transcripts (for example two
 * adapters on the same seed): shared day/phase/round windows must carry
 * identical prompt fingerprints, otherwise adapter-specific content is
 * flagged for review. Cross-day memory blocking itself is enforced by
 * dispatcher scratchpad clearing at day close.
 */
export function comparePromptParity(
  first: readonly TranscriptEntry[],
  second: readonly TranscriptEntry[],
): PromptParityReport {
  const key = (entry: TranscriptEntry) =>
    `${entry.day}:${entry.phase}:${entry.round}`;
  const fingerprints = new Map<string, string>();
  for (const entry of first) {
    fingerprints.set(key(entry), entry.promptFingerprint);
  }
  let matching = 0;
  const divergent: string[] = [];
  for (const entry of second) {
    const expected = fingerprints.get(key(entry));
    if (expected === undefined) continue;
    if (expected === entry.promptFingerprint) matching += 1;
    else divergent.push(key(entry));
  }
  const compared = matching + divergent.length;
  return { compared, matching, divergent, parityHeld: divergent.length === 0 };
}
