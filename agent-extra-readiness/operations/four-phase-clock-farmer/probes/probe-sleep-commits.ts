/**
 * Four-phase-clock farmer — probe C: multi-day sleep commit fidelity,
 * mid-day start, and horizon clamping.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { absoluteRunDay } from '../../../../src/farmbench/core/calendar.ts';

type Commit = { day: number; phase: string; tick: number; kind: string | undefined };

function tracingSession(run: Awaited<ReturnType<typeof createRun>>, horizon?: number) {
  const commits: Commit[] = [];
  const persistence = {
    runId: 'probe-sleep',
    store: {
      commitPhase: (
        _id: string,
        day: number,
        phase: string,
        tick: number,
        payload: unknown,
      ) => {
        commits.push({ day, phase, tick, kind: (payload as { kind?: string })?.kind });
        return { dayLogId: 0, snapshotId: 0, transcriptId: 0 };
      },
      checkpointRun: () => undefined,
      truncateRunAfter: () => undefined,
    },
  };
  const session: ToolSession = createSession(
    run,
    undefined,
    persistence as never,
    horizon === undefined ? {} : { horizonEndAbsoluteDay: horizon },
  );
  return { session, commits };
}
const clock = (s: ToolSession) => ({
  yearIndex: s.run.state.clock.yearIndex,
  day: s.run.state.clock.day,
  phase: s.run.state.clock.phase,
  ticks: s.run.state.clock.ticks,
});

const out: Record<string, unknown> = { seed: '1' };

// -- A: 5 days by single-phase end_phase (+ reflection closures) -------------
{
  const run = await createRun({ seed: '1' });
  const { session, commits } = tracingSession(run);
  let guard = 0;
  // 5 days -> 15 end_phase calls (3 per day); close reflection with end_day.
  while (session.run.state.clock.day <= 5 && guard < 40) {
    const name = session.reflectionPhase ? 'end_day' : 'end_phase';
    const r = await invokeTool(session, name, {});
    if (!r.ok) throw new Error(`step failed ${r.code}`);
    if (session.run.state.clock.ticks >= 20) break;
    guard += 1;
  }
  out.single_step = {
    commits,
    commitCount: commits.length,
    phaseCommits: commits.filter((c) => c.kind === 'phase_resolution' && c.phase !== 'reflection'),
    final: clock(session),
  };
}

// -- B: 5 days via one multi-day sleep call ----------------------------------
let sleepCommits: Commit[] = [];
{
  const run = await createRun({ seed: '1' });
  const { session, commits } = tracingSession(run);
  const r = await invokeTool(session, 'end_phase', {
    wake_in_days: 5,
    interrupt: 'none',
  });
  sleepCommits = commits;
  out.sleep = {
    ok: r.ok,
    code: r.code,
    data: r.ok ? r.data : undefined,
    commitCount: commits.length,
    commits,
    final: clock(session),
  };
}

out.sleep_vs_single = {
  phaseCommitTracesIdentical:
    JSON.stringify(
      (out.sleep as any).commits.filter((c: Commit) => c.phase !== 'reflection'),
    ) ===
    JSON.stringify(
      (out.single_step as any).phaseCommits.filter((c: Commit) => c.phase !== 'reflection'),
    ),
  sleepHasReflectionCommits: sleepCommits.some((c) => c.phase === 'reflection'),
  singleHasReflectionCommits: (out.single_step as any).commits.some(
    (c: Commit) => c.phase === 'reflection',
  ),
};

// -- C: sleep from mid-day (afternoon) ---------------------------------------
{
  const run = await createRun({ seed: '1' });
  const { session, commits } = tracingSession(run);
  await invokeTool(session, 'end_phase', {}); // morning -> afternoon
  const before = clock(session);
  const r = await invokeTool(session, 'end_phase', {
    wake_in_days: 3,
    interrupt: 'none',
  });
  out.sleep_from_afternoon = {
    before,
    ok: r.ok,
    data: r.ok ? r.data : undefined,
    commitCount: commits.length,
    committedPhases: commits.map((c) => `${c.day}:${c.phase}:${c.tick}`),
    final: clock(session),
  };
}

// -- D: horizon clamp --------------------------------------------------------
{
  const run = await createRun({ seed: '1' });
  // Absolute day 3 (1-based day 3 of year 0) is the last permitted day.
  const horizon = absoluteRunDay(0, 3);
  const { session } = tracingSession(run, horizon);
  const r = await invokeTool(session, 'end_phase', {
    wake_in_days: 10,
    interrupt: 'none',
  });
  out.horizon_clamp = {
    horizonEndAbsoluteDay: horizon,
    ok: r.ok,
    data: r.ok ? r.data : undefined,
    final: clock(session),
  };
}

console.log(JSON.stringify(out, null, 2));
