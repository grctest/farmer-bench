/** Seed-1 probe: deadlines and lock visibility in buildObservation vs dispatcher get_observation. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
  sessionOperatorTelemetry,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

// Direct observation (engine seam, no dispatcher telemetry).
const direct = buildObservation(session.run.state);
const directData = direct as unknown as Record<string, unknown>;

// Dispatcher observation at the opening tick.
const opening = await invokeTool(session, 'get_observation');
const openingData = opening.data as Record<string, unknown>;
const openingDeadlines = (openingData['deadlines'] ?? []) as readonly Record<string, unknown>[];

// Trigger a 3-strike lock then re-read observation.
const badArgs = { machineId: 'M-PROBE-MISSING' };
for (let attempt = 1; attempt <= 3; attempt += 1) {
  await invokeTool(session, 'unlay_machine', badArgs);
}
const lockedObs = await invokeTool(session, 'get_observation');
const lockedData = lockedObs.data as Record<string, unknown>;
const telemetry = sessionOperatorTelemetry(session);

// After a real state mutation (hire) the observation reflects it.
const hireRun = await createRun({ seed: '1' });
const hireSession = createSession(hireRun);
const beforeHire = await invokeTool(hireSession, 'get_observation');
const beforeHireData = beforeHire.data as Record<string, unknown>;
const hire = await invokeTool(hireSession, 'hire_worker', { role: 'field', name: 'Observable Hire' });
const afterHire = await invokeTool(hireSession, 'get_observation');
const afterHireData = afterHire.data as Record<string, unknown>;
const crewBefore = ((beforeHireData['readiness'] as Record<string, unknown>)['crew'] as readonly unknown[]).length;
const crewAfter = ((afterHireData['readiness'] as Record<string, unknown>)['crew'] as readonly unknown[]).length;

const deadlineIds = openingDeadlines.map((deadline) => deadline['id']);
const sampleDeadline = openingDeadlines[0] ?? null;

const report = {
  seed: run.seed,
  buildObservation: {
    hasDeadlines: Array.isArray(directData['deadlines']),
    deadlineCount: (directData['deadlines'] as readonly unknown[]).length,
    hasPhaseLocks: Object.hasOwn(directData, 'phaseLocks'),
    hasRounds: Object.hasOwn(directData, 'rounds'),
  },
  getObservationOpening: {
    code: opening.code,
    deadlineCount: openingDeadlines.length,
    deadlineIds,
    sampleDeadline,
    allDeadlinesHaveEnablingTool: openingDeadlines.every(
      (deadline) => typeof deadline['enablingTool'] === 'string',
    ),
    enablingToolsRegistered: openingDeadlines
      .map((deadline) => deadline['enablingTool'])
      .filter((tool): tool is string => typeof tool === 'string')
      .map((tool) => ({ tool, registered: findTool(tool) !== undefined })),
    hasPhaseLocks: Object.hasOwn(openingData, 'phaseLocks'),
    rounds: openingData['rounds'],
    horizonFields: Object.keys(openingData).filter((key) => /horizon|deadline/i.test(key)),
  },
  whileLocked: {
    telemetryPhaseLocks: telemetry.phaseLocks,
    observationPhaseLocks: lockedData['phaseLocks'],
    phaseLocksPresent: Object.hasOwn(lockedData, 'phaseLocks'),
  },
  afterMutation: {
    hireCode: hire.code,
    crewBefore,
    crewAfter,
    observationRebuilt: crewAfter === crewBefore + 1,
  },
};

console.log(JSON.stringify(report, null, 2));
