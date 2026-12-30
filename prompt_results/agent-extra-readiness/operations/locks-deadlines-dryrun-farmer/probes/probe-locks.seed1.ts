/** Seed-1 dispatcher probe: 3-strike lock reachability, metadata, telemetry and phase clearing. */
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  sessionOperatorTelemetry,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const seed = run.seed;

const badArgs = { machineId: 'M-PROBE-MISSING' };
const hashBefore = stateHash(session.run.state);

const failedCalls: Array<Record<string, unknown>> = [];
for (let attempt = 1; attempt <= 3; attempt += 1) {
  const result = await invokeTool(session, 'unlay_machine', badArgs);
  failedCalls.push({
    attempt,
    ok: result.ok,
    code: result.code,
    data: result.data,
    roundsUsed: result.roundsUsed,
    roundsLeft: result.roundsLeft,
  });
}
const hashAfterFailures = stateHash(session.run.state);

const lockedCall = await invokeTool(session, 'unlay_machine', badArgs);
const telemetry = sessionOperatorTelemetry(session);

const obsLocked = await invokeTool(session, 'get_observation');
const obsLockedData = obsLocked.data as Record<string, unknown>;

const endPhase = await invokeTool(session, 'end_phase');
const obsAfterPhase = await invokeTool(session, 'get_observation');
const obsAfterPhaseData = obsAfterPhase.data as Record<string, unknown>;

const afterClear = await invokeTool(session, 'unlay_machine', badArgs);

// Unknown tool path (duplicate strike implementation inside invokeToolCore).
const unknownRun = await createRun({ seed: '1' });
const unknownSession = createSession(unknownRun);
const unknownCalls: Array<Record<string, unknown>> = [];
for (let attempt = 1; attempt <= 3; attempt += 1) {
  const result = await invokeTool(unknownSession, 'no_such_tool_probe', { x: 1 });
  unknownCalls.push({ attempt, ok: result.ok, code: result.code, data: result.data });
}

const report = {
  seed,
  lockEquivalenceKey: 'unlay_machine + identical args',
  stateHashBefore: hashBefore,
  stateHashAfterThreeFailures: hashAfterFailures,
  failuresMutatedState: hashBefore !== hashAfterFailures,
  failedCalls,
  lockedCall: {
    ok: lockedCall.ok,
    code: lockedCall.code,
    data: lockedCall.data,
  },
  telemetryPhaseLocks: telemetry.phaseLocks,
  observationWhileLocked: {
    hasPhaseLocks: Object.hasOwn(obsLockedData, 'phaseLocks'),
    phaseLocks: obsLockedData['phaseLocks'],
    rounds: obsLockedData['rounds'],
  },
  phaseAdvance: {
    code: endPhase.code,
    clock: session.run.state.clock,
  },
  observationAfterPhase: {
    phaseLocks: obsAfterPhaseData['phaseLocks'],
  },
  callAfterPhaseClear: {
    ok: afterClear.ok,
    code: afterClear.code,
    data: afterClear.data,
  },
  unknownToolCalls: unknownCalls,
};

console.log(JSON.stringify(report, null, 2));
