/**
 * Stage 3 recording probe (prompt 54).
 * Do causal night signals, replayed filings and the response tool create,
 * deduplicate and settle real complaint records?
 * Run: bun prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/probes/probe-recording.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  applyCommunityComplaintEvents,
  complaintRecords,
} from '../../../../src/farmbench/engine/community.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const day = 60;
const ticks = (day - 1) * 4 + 3;
const nightClock = { yearIndex: 0, day, phase: 'night' as const, ticks, hour: 21 };

const nuisanceState = {
  ...run.state,
  clock: nightClock,
  fields: run.state.fields.map((field, index) =>
    index === 0 ? { ...field, erosionLossKgHa: 40 } : field,
  ),
  extendedSystems: {
    ...run.state.extendedSystems,
    waste: {
      ...(run.state.extendedSystems?.waste ?? {}),
      spills: [
        {
          id: 'SPILL-TEST-1',
          material: 'manure',
          quantity: 50,
          unit: 'bu',
          recordedAt: { yearIndex: 0, day: 59, phase: 'evening' as const, ticks: 58 * 4 + 2, hour: 18 },
          reportingThresholdStatus: 'unconfigured' as const,
        },
      ],
    },
    incidents: [
      {
        id: 'INC-TEST-1',
        kind: 'animal_escape',
        status: 'open',
        openedDay: 59,
        openedYearIndex: 0,
        actions: [],
        lossPosted: false,
      },
    ],
  },
  workOrders: [
    { id: 'WO-TEST-1', operation: 'harvest', status: 'queued' },
  ],
} as any;

const afterNight = applyCommunityComplaintEvents(nuisanceState, nightClock as any);
const causalNotices = (afterNight.notices ?? [])
  .filter((n: any) => String(n.code ?? '').startsWith('COMPLAINT_'))
  .map((n: any) => ({
    id: n.id,
    code: n.code,
    neighbourId: n.neighbourId,
    message: n.message,
  }));
const recordsAfterFirst = complaintRecords(afterNight);

// Re-run the same night: nothing must double-count.
const afterSecond = applyCommunityComplaintEvents(afterNight, nightClock as any);
const recordsAfterSecond = complaintRecords(afterSecond);
const standingAfterFirst = (afterNight.neighbours ?? []).map((n: any) => ({
  id: n.id,
  standing: n.standing,
  complaints: n.complaints,
}));
const standingAfterSecond = (afterSecond.neighbours ?? []).map((n: any) => ({
  id: n.id,
  standing: n.standing,
  complaints: n.complaints,
}));

// Replay a farm-filed complaint for the same neighbour/kind/day.
const session = createSession(run);
const firstFile = await invokeTool(session, 'file_complaint', {
  neighbourId: 'neighbour-apiary',
  kind: 'drift',
  magnitude: 1,
});
const secondFile = await invokeTool(session, 'file_complaint', {
  neighbourId: 'neighbour-apiary',
  kind: 'drift',
  magnitude: 1,
});
const apiaryAfterFile = session.run.state.neighbours?.find(
  (n) => n.id === 'neighbour-apiary',
);

// Respond to a world-filed complaint against the farm (causal notice + record).
const morningClock = {
  yearIndex: 0,
  day: day + 1,
  phase: 'morning' as const,
  ticks: ticks + 1,
  hour: 6,
};
const morningState = {
  ...afterNight,
  clock: morningClock,
  workOrders: [],
  extendedSystems: { ...afterNight.extendedSystems, incidents: [] },
};
const respondSession = createSession({ ...run, state: morningState });
const targetRecord = recordsAfterFirst.find((r) => r.kind === 'odour');
const cashBefore = respondSession.run.state.finance.cashCents;
const missingNeighbour = await invokeTool(respondSession, 'respond_to_complaint', {
  complaintId: targetRecord?.id,
});
const response = await invokeTool(respondSession, 'respond_to_complaint', {
  complaintId: targetRecord?.id,
  neighbourId: targetRecord?.neighbourId,
});
const cashAfter = respondSession.run.state.finance.cashCents;
const neighbourAfterResponse = respondSession.run.state.neighbours?.find(
  (n) => n.id === targetRecord?.neighbourId,
);
const responseTwice = await invokeTool(respondSession, 'respond_to_complaint', {
  complaintId: targetRecord?.id,
  neighbourId: targetRecord?.neighbourId,
});

// A work order whose status is the real completion literal `complete` (not
// the non-existent `completed`): does the night still raise a noise complaint?
const completedState = {
  ...run.state,
  clock: nightClock,
  workOrders: [{ id: 'WO-DONE-1', operation: 'harvest', status: 'complete' }],
} as any;
const afterCompleted = applyCommunityComplaintEvents(completedState, nightClock as any);
const completedNoiseNotices = (afterCompleted.notices ?? [])
  .filter((n: any) => n.code === 'COMPLAINT_NOISE')
  .map((n: any) => ({ id: n.id, code: n.code, neighbourId: n.neighbourId }));

const out = {
  seed: '1',
  completedHarvestOrderNoiseComplaint: completedNoiseNotices,
  nightDay: day,
  causalNotices,
  recordsAfterFirstNight: recordsAfterFirst.map((r) => ({
    id: r.id,
    neighbourId: r.neighbourId,
    kind: r.kind,
    magnitude: r.magnitude,
    source: r.source,
  })),
  recordsAfterSecondNight: recordsAfterSecond.length,
  standingAfterFirst,
  standingAfterSecond,
  fileComplaintReplay: {
    first: { code: firstFile.code, data: firstFile.data },
    second: { code: secondFile.code, data: secondFile.data },
    apiaryStanding: apiaryAfterFile?.standing,
    apiaryComplaints: apiaryAfterFile?.complaints,
  },
  respondToComplaint: {
    complaintId: targetRecord?.id,
    withoutNeighbourArg: {
      code: missingNeighbour.code,
      error: (missingNeighbour as any).error ?? missingNeighbour.data,
    },
    withNeighbourArg: { code: response.code, data: response.data },
    costCents: cashBefore - cashAfter,
    neighbourStandingAfter: neighbourAfterResponse?.standing,
    secondResponse: {
      code: responseTwice.code,
      data: responseTwice.data,
    },
  },
};
console.log(JSON.stringify(out, null, 2));
