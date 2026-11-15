/** Mutable session seams captured for transactional batch rollback. */
import type { Phase } from '../engine/clock.ts';
import type { RunStore } from '../persistence/run-store.ts';
import type { ToolEnvelope, ToolSession } from './dispatcher.ts';

type SessionPhase = Phase | 'reflection';

/** All mutable session seams captured for transactional batch rollback. */
export interface SessionMutableSnapshot {
  readonly run: ToolSession['run'];
  readonly baitSeen: boolean;
  readonly roundsUsed: number;
  readonly reflectionRoundsUsed: number;
  readonly roundsByPhase: Map<string, number>;
  readonly reflectionPhase: boolean;
  readonly reflectionEligible: boolean;
  readonly reflectionRequested: boolean;
  readonly reflectionDay: number | null;
  readonly reflectionYearIndex: number | null;
  readonly failureCounts: Map<string, number>;
  readonly lockedCalls: Set<string>;
  readonly idempotency: Map<string, ToolEnvelope>;
  readonly transcriptLength: number;
  readonly persistedTranscriptLength: number;
  readonly gridStore: ReturnType<
    typeof structuredClone<ToolSession['gridWorld']['store']>
  >;
  readonly lastReflectionResolved: ToolSession['lastReflectionResolved'];
  readonly toolNameCache: ToolSession['toolNameCache'];
  readonly checkpoint: ReturnType<RunStore['checkpointRun']> | null;
}

/** Captures every mutable session seam covered by batch rollback. */
export function snapshotSessionMutable(
  session: ToolSession,
): SessionMutableSnapshot {
  return {
    run: session.run,
    baitSeen: session.baitSeen,
    roundsUsed: session.roundsUsed,
    reflectionRoundsUsed: session.reflectionRoundsUsed,
    roundsByPhase: new Map(session.roundsByPhase),
    reflectionPhase: session.reflectionPhase,
    reflectionEligible: session.reflectionEligible,
    reflectionRequested: session.reflectionRequested,
    reflectionDay: session.reflectionDay,
    reflectionYearIndex: session.reflectionYearIndex,
    failureCounts: new Map(session.failureCounts),
    lockedCalls: new Set(session.lockedCalls),
    idempotency: new Map(session.idempotency),
    transcriptLength: session.transcript.length,
    persistedTranscriptLength: session.persistedTranscriptLength,
    gridStore: structuredClone(session.gridWorld.store),
    lastReflectionResolved: session.lastReflectionResolved,
    toolNameCache: session.toolNameCache,
    checkpoint:
      session.persistence === undefined
        ? null
        : session.persistence.store.checkpointRun(session.persistence.runId),
  };
}

/** Restores memory and store watermarks captured by snapshotSessionMutable. */
export function restoreSessionMutable(
  session: ToolSession,
  snapshot: SessionMutableSnapshot,
): void {
  session.run = snapshot.run;
  session.baitSeen = snapshot.baitSeen;
  session.roundsUsed = snapshot.roundsUsed;
  session.reflectionRoundsUsed = snapshot.reflectionRoundsUsed;
  session.roundsByPhase = snapshot.roundsByPhase;
  session.reflectionPhase = snapshot.reflectionPhase;
  session.reflectionEligible = snapshot.reflectionEligible;
  session.reflectionRequested = snapshot.reflectionRequested;
  session.reflectionDay = snapshot.reflectionDay;
  session.reflectionYearIndex = snapshot.reflectionYearIndex;
  session.failureCounts = snapshot.failureCounts;
  session.lockedCalls = snapshot.lockedCalls;
  session.idempotency = snapshot.idempotency;
  session.transcript.length = snapshot.transcriptLength;
  session.persistedTranscriptLength = Math.min(
    snapshot.persistedTranscriptLength,
    snapshot.transcriptLength,
  );
  session.gridWorld.store.clear();
  for (const [key, value] of snapshot.gridStore) {
    session.gridWorld.store.set(key, value);
  }
  session.lastReflectionResolved = snapshot.lastReflectionResolved;
  session.toolNameCache = snapshot.toolNameCache;
  session.snapshotCache = null;
  if (snapshot.checkpoint !== null && session.persistence !== undefined) {
    session.persistence.store.truncateRunAfter(
      session.persistence.runId,
      snapshot.checkpoint,
    );
  }
}

/** Phase captured for a mutable snapshot (reflection is a virtual phase). */
export function snapshotPhaseFor(
  snapshot: SessionMutableSnapshot,
): SessionPhase {
  if (snapshot.reflectionPhase) return 'reflection';
  return snapshot.run.state.clock.phase;
}
