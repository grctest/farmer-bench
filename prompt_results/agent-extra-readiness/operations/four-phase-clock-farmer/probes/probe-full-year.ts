/**
 * Four-phase-clock farmer — probe B: full 1460-tick year via the dispatcher,
 * per-tick commit trace, and two independent --seed 1 runs for comparability.
 */
import { createRun, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { PHASES } from '../../../../src/farmbench/engine/clock.ts';

type Commit = { day: number; phase: string; tick: number; kind: string | undefined };
type Trace = {
  commits: Commit[];
  final: { yearIndex: number; day: number; phase: string; ticks: number };
  finalHash: string;
  endPhaseCalls: number;
  endDayCalls: number;
  reflectionClosures: number;
};

function makeTracingSession(
  run: Awaited<ReturnType<typeof createRun>>,
  runId: string,
): { session: ToolSession; commits: Commit[] } {
  const commits: Commit[] = [];
  const persistence = {
    runId,
    store: {
      commitPhase: (
        _runId: string,
        day: number,
        phase: string,
        tick: number,
        payload: unknown,
      ) => {
        const p = payload as { kind?: string } | undefined;
        commits.push({ day, phase, tick, kind: p?.kind });
        return { dayLogId: 0, snapshotId: 0, transcriptId: 0 };
      },
      checkpointRun: () => undefined,
      truncateRunAfter: () => undefined,
    },
  };
  const session = createSession(run, undefined, persistence as never);
  return { session, commits };
}

async function runYear(seed: string): Promise<Trace> {
  const run = await createRun({ seed });
  const { session, commits } = makeTracingSession(run, `probe-${seed}`);
  let endPhaseCalls = 0;
  let endDayCalls = 0;
  let reflectionClosures = 0;
  let guard = 0;
  while (session.run.state.clock.ticks < 1460 && guard < 2000) {
    const reflecting = session.reflectionPhase === true;
    const name = reflecting ? 'end_day' : 'end_phase';
    const r = await invokeTool(session, name, {});
    if (!r.ok) throw new Error(`${name} failed: ${r.code}`);
    if (reflecting) {
      endDayCalls += 1;
      reflectionClosures += 1;
    } else {
      endPhaseCalls += 1;
    }
    guard += 1;
  }
  const clock = session.run.state.clock;
  return {
    commits,
    final: {
      yearIndex: clock.yearIndex,
      day: clock.day,
      phase: clock.phase,
      ticks: clock.ticks,
    },
    finalHash: stateHash(session.run.state),
    endPhaseCalls,
    endDayCalls,
    reflectionClosures,
  };
}

const a = await runYear('1');
const b = await runYear('1');

function traceSummary(t: Trace) {
  const phaseCounts: Record<string, number> = {};
  const tickSet = new Set(t.commits.map((c) => c.tick));
  const duplicated = t.commits
    .map((c) => c.tick)
    .filter((tick, i, arr) => arr.indexOf(tick) !== i);
  const missing = Array.from({ length: 1460 }, (_, i) => i + 1).filter(
    (tick) => !tickSet.has(tick),
  );
  for (const c of t.commits) phaseCounts[c.phase] = (phaseCounts[c.phase] ?? 0) + 1;
  const seq = t.commits.map((c) => c.phase);
  const expectedSeq: string[] = [];
  for (let d = 0; d < 365; d += 1) for (const p of PHASES) expectedSeq.push(p);
  return {
    commitCount: t.commits.length,
    phaseCounts,
    duplicatedTickCount: duplicated.length,
    duplicatedSample: duplicated.slice(0, 5),
    missingTickCount: missing.length,
    missingSample: missing.slice(0, 5),
    first8: t.commits.slice(0, 8),
    last4: t.commits.slice(-4),
    phaseSequenceMatchesCanonical: JSON.stringify(seq) === JSON.stringify(expectedSeq),
    everyCommitKindPhaseResolution:
      t.commits.every((c) => c.kind === 'phase_resolution'),
    final: t.final,
    finalHash: t.finalHash,
    endPhaseCalls: t.endPhaseCalls,
    endDayCalls: t.endDayCalls,
    reflectionClosures: t.reflectionClosures,
  };
}

const sa = traceSummary(a);
const sb = traceSummary(b);
console.log(
  JSON.stringify(
    {
      seed: '1',
      runA: sa,
      runB: sb,
      comparability: {
        commitTracesIdentical:
          JSON.stringify(a.commits) === JSON.stringify(b.commits),
        finalClocksIdentical: JSON.stringify(a.final) === JSON.stringify(b.final),
        finalHashesIdentical: a.finalHash === b.finalHash,
      },
    },
    null,
    2,
  ),
);
