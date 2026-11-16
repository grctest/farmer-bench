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

/** Bounds oversized read payloads without returning the raw state object. */
export function boundToolResultData(data: unknown): unknown {
  let text: string;
  try {
    text = JSON.stringify(data);
  } catch {
    return data;
  }
  if (text.length <= MAX_TOOL_RESULT_BYTES) return data;
  const bytes = new TextEncoder().encode(text).length;
  return {
    truncated: true,
    bytes,
    limit: MAX_TOOL_RESULT_BYTES,
    digest: canonicalHash(data),
    preview: text.slice(0, Math.min(2_000, MAX_TOOL_RESULT_BYTES)),
  };
}
