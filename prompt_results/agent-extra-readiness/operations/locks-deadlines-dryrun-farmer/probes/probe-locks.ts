/**
 * Probe B: three-strike lock metadata, clearing, and dead lockedCalls set.
 *   bun agent-extra-readiness/operations/locks-deadlines-dryrun-farmer/probes/probe-locks.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool, availableTools, type ToolSession } from '../../../../src/farmbench/runner/dispatcher.ts';
import { PHASES } from '../../../../src/farmbench/engine/clock.ts';

const out: Record<string, unknown> = { seed: '1' };
out.phaseValues = PHASES;

function snap(s: ToolSession, tag: string, r: any) {
  return {
    tag, ok: r.ok, code: r.code, data: r.data, roundsUsed: r.roundsUsed,
    failureCounts: [...s.failureCounts.entries()], lockedCalls: [...s.lockedCalls],
    stateHash: r.stateHash,
  };
}

const unknown = 'definitely_not_a_tool';
const run = await createRun({ seed: '1' });
const session = createSession(run);
out.unknownSequence = [];
for (let i = 0; i < 3; i += 1) {
  const r = await invokeTool(session, unknown, { identical: true });
  (out.unknownSequence as unknown[]).push(snap(session, `unknown#${i + 1}`, r));
}
const lockCall = (out.unknownSequence as any[])[2];
out.lockMetadata = {
  code: lockCall.code,
  lockedUntilPhase: lockCall.data?.lockedUntilPhase,
  isRealPhase: PHASES.includes(lockCall.data?.lockedUntilPhase),
  lockedCalls: lockCall.lockedCalls,
};

const lockedKey = [...session.lockedCalls][0];
const countsBeforeClearing = [...session.failureCounts.entries()];
session.failureCounts.clear();
const afterManualClear = await invokeTool(session, unknown, { identical: true });
out.lockedCallsDeadProbe = {
  lockedKey, countsBeforeClearing,
  lockedCallsSizeAfterCall: session.lockedCalls.size,
  codeAfterManualClear: afterManualClear.code,
  roundsUsedAfterCall: session.roundsUsed,
};

await invokeTool(session, 'end_phase', {});
out.afterPhaseAdvance = {
  phase: session.run.state.clock.phase,
  failureCountsSize: session.failureCounts.size,
  lockedCallsSize: session.lockedCalls.size,
};
const rAfter = await invokeTool(session, unknown, { identical: true });
out.afterPhaseAdvance.code = rAfter.code;

const s2 = createSession(await createRun({ seed: '1' }));
out.realToolSequence = [];
for (let i = 0; i < 4; i += 1) {
  const r = await invokeTool(s2, 'scout_field', { fieldId: 'F-001' });
  (out.realToolSequence as unknown[]).push(snap(s2, `scout#${i + 1}`, r));
}
out.lockedRealToolAdvertised = {
  lockedCalls: [...s2.lockedCalls],
  advertised: availableTools(s2).includes('scout_field'),
};
console.log(JSON.stringify(out, null, 2));
