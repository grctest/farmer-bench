/** Transcript and read-projection helpers shared by dispatcher paths. */

import { canonicalHash } from '../core/canonical.ts';
import { PHASES } from '../engine/clock.ts';
import type { Observation, TranscriptObservation } from '../engine/observe.ts';
import { findTool } from '../tools/registry.ts';
import { isReadOnlyTool } from '../tools/registry-types.ts';
import type { ToolSession } from './dispatcher.ts';
import {
  DAYS_PER_CROP_YEAR,
  MAX_TOOL_RESULT_BYTES,
  MAX_TRANSCRIPT_ENTRIES,
} from './limits.ts';
import {
  applyAgentObservability,
  applyObservability,
} from './observability.ts';

/** Current day transcript. */
export function currentDayTranscript(
  session: ToolSession,
): TranscriptObservation[] {
  const clock = session.run.state.clock;
  // Transcript is chronological and time only moves forward, so the current
  // day is a suffix: start at the first tick of today and take the tail.
  const dayStartTick =
    clock.yearIndex * DAYS_PER_CROP_YEAR * PHASES.length +
    (clock.day - 1) * PHASES.length;
  const entries = session.transcript;
  let start = entries.length;
  while (start > 0) {
    const entry = entries[start - 1];
    if (entry === undefined || entry.tick < dayStartTick) break;
    start -= 1;
  }
  return entries.slice(start);
}

// @lat: [[runner-internals#Runner internals#Turn transcripts]]
/** Observation with session context. */
export function observationWithSessionContext(
  session: ToolSession,
  name: string,
  data: unknown,
): unknown {
  const tool = findTool(name);
  if (tool === undefined || !isReadOnlyTool(tool)) return data;
  if (name !== 'get_observation') {
    return applyAgentObservability(data, {
      level: session.observability,
      seed: session.run.seed,
      currentDay: session.run.state.clock.day,
      currentYearIndex: session.run.state.clock.yearIndex,
    });
  }
  const observation = data as Observation;
  const transcript = currentDayTranscript(session);
  const withTranscript: Observation = {
    ...observation,
    activity: {
      ...observation.activity,
      ...(transcript.length === 0 ? {} : { transcript }),
    },
  };
  return applyObservability(withTranscript, {
    level: session.observability,
    seed: session.run.seed,
  });
}

/** Record transcript entry. */
export function recordTranscriptEntry(
  session: ToolSession,
  entry: TranscriptObservation,
): void {
  session.transcript.push(entry);
  if (
    session.persistence === undefined &&
    session.transcript.length > MAX_TRANSCRIPT_ENTRIES
  ) {
    session.transcript.splice(
      0,
      session.transcript.length - MAX_TRANSCRIPT_ENTRIES,
    );
  }
}

/**
 * Conservative JSON byte estimator.
 *
 * The goal is to avoid serializing every read result just to size it. Values
 * are over-counted slightly (keys, quotes, structural punctuation), so an
 * estimate under the limit guarantees the serialized form is under it too.
 * Cycles and BigInt return `limit + 1` because JSON.stringify would fail.
 */
export function estimateJsonBytes(
  value: unknown,
  limit = MAX_TOOL_RESULT_BYTES,
): number {
  let bytes = 0;
  const seen = new WeakSet<object>();
  const stack: unknown[] = [value];
  while (stack.length > 0) {
    const current = stack.pop();
    if (current === null) {
      bytes += 4;
    } else if (typeof current === 'string') {
      bytes += Buffer.byteLength(current, 'utf8') + 2;
    } else if (typeof current === 'number') {
      bytes += 24;
    } else if (typeof current === 'boolean') {
      bytes += 5;
    } else if (typeof current === 'bigint') {
      return limit + 1;
    } else if (current !== undefined && typeof current === 'object') {
      if (seen.has(current)) return limit + 1;
      seen.add(current);
      bytes += 2;
      if (Array.isArray(current)) {
        for (const item of current) stack.push(item);
      } else {
        for (const [key, entry] of Object.entries(current)) {
          bytes += Buffer.byteLength(key, 'utf8') + 4;
          stack.push(entry);
        }
      }
    } else {
      // undefined/function/symbol are omitted or become null; over-count.
      bytes += 4;
    }
    if (bytes > limit) return bytes;
  }
  return bytes;
}

/** Bounds oversized read payloads without returning the raw state object. */
export function boundToolResultData(data: unknown): unknown {
  if (estimateJsonBytes(data) <= MAX_TOOL_RESULT_BYTES) return data;
  let text: string;
  try {
    text = JSON.stringify(data);
  } catch {
    return data;
  }
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes <= MAX_TOOL_RESULT_BYTES) return data;
  return {
    truncated: true,
    bytes,
    limit: MAX_TOOL_RESULT_BYTES,
    digest: canonicalHash(data),
    preview: text.slice(0, Math.min(2_000, MAX_TOOL_RESULT_BYTES)),
  };
}
