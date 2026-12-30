/**
 * Fixed-seed (seed=1) probe: do the contractor orientation surfaces agree on
 * the shared weekly crew-day pool, booked share, remaining availability, and
 * cancellation term before the agent books capacity?
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/shared-resource-contention-farmer/probes/probe-01-orientation-surfaces.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { contractorPoolCrewDays, bookContractor, contractorAvailableCrewDays, contractorWeekQuote } from '../../../../../src/farmbench/engine/contractor-capacity.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const session = createSession({ ...base, state: structuredClone(base.state) });

type WeekView = {
  service: string;
  weekIndex: number;
  poolCrewDays: number;
  bookedCrewDays: number;
  remainingCapacityPct: number;
  quotedRateCents: number;
  availableCrewDays?: number;
  seededBookedCrewDays?: number;
};

async function marketWeek(service: string, weekIndex: number): Promise<WeekView | null> {
  const env = await invokeTool(session, 'get_contractor_market', {});
  const row = ((env.data as any).quotes as any[]).find((q) => q.service === service);
  return row?.weeks?.[weekIndex] ?? null;
}
async function observationWeek(service: string, weekIndex: number): Promise<WeekView | null> {
  const env = await invokeTool(session, 'get_observation', {});
  return (env.data as any).contractor?.quotes?.[service]?.weeks?.[weekIndex] ?? null;
}
async function machineryWeek(service: string, weekIndex: number): Promise<WeekView | null> {
  const env = await invokeTool(session, 'get_machinery_status', {});
  const row = ((env.data as any).contractor?.quotes as any[]).find((q) => q.service === service);
  return row?.weeks?.[weekIndex] ?? null;
}
async function sharedMarketWeek(service: string, weekIndex: number): Promise<WeekView | null> {
  const env = await invokeTool(session, 'get_shared_market', { service });
  const row = ((env.data as any).contractor?.weeks as any[]) ?? [];
  return row.find((q) => q.weekIndex === weekIndex) ?? null;
}
async function workerCrewPool(service: string): Promise<any> {
  const env = await invokeTool(session, 'get_worker_exposure', { workerId: 'W-1' });
  return ((env.data as any).capacity?.crewPool?.services as any[] ?? []).find(
    (row) => row.service === service,
  );
}
function compact(v: any) {
  if (v === null || v === undefined) return v;
  return {
    poolCrewDays: v.poolCrewDays,
    bookedCrewDays: v.bookedCrewDays,
    seededBookedCrewDays: v.seededBookedCrewDays,
    remainingCapacityPct: v.remainingCapacityPct,
    availableCrewDays: v.availableCrewDays,
    quotedRateCents: v.quotedRateCents,
  };
}

const report: Record<string, unknown> = { seed, service: 'till', weekIndex: 0 };
const poolFormula = contractorPoolCrewDays(seed, 'till', 0, 0);
report['poolFormula'] = poolFormula;
report['baseline'] = {
  market: compact(await marketWeek('till', 0)),
  observation: compact(await observationWeek('till', 0)),
  machineryStatus: compact(await machineryWeek('till', 0)),
  sharedMarket: compact(await sharedMarketWeek('till', 0)),
  workerExposureCrewPool: compact(await workerCrewPool('till')),
  marketCancellationPct: ((await invokeTool(session, 'get_contractor_market', {})).data as any)
    .cancellationPct,
};

// An immediate hire consumes crew days through a persisted week marker.
const immediate = await invokeTool(session, 'hire_contractor', {
  service: 'till',
  fieldId: 'F-001',
});
report['immediateHire'] = {
  code: immediate.code,
  crewDays: (immediate.data as any)?.booking?.crewDays,
  ratePerAcre: (immediate.data as any)?.ratePerAcre,
  marketWeekQuoteAtCharge: compact(await marketWeek('till', 0)),
};

report['afterImmediateHire'] = {
  market: compact(await marketWeek('till', 0)),
  observation: compact(await observationWeek('till', 0)),
  machineryStatus: compact(await machineryWeek('till', 0)),
  sharedMarket: compact(await sharedMarketWeek('till', 0)),
  workerExposureCrewPool: compact(await workerCrewPool('till')),
};

// Also show the over-availability booking gate bug: tiling week 0 publishes
// 6 availableCrewDays after the NPC arena share, while bookContractor gates
// on the raw pool. Try an 8-crew-day booking on F-001 (needs a second field
// to avoid an overlap); use create_lease to add F-002 (80 acres).
const lease = await invokeTool(session, 'create_lease', { parcelId: 'river_bottom_80' });
report['lease'] = { code: lease.code, fieldId: (lease.data as any)?.fieldId };
const tilingMarketBefore = await marketWeek('tiling', 0);
const overBooking = await invokeTool(session, 'hire_contractor', {
  service: 'tiling',
  fieldId: 'F-002',
  startDay: 3,
  endDay: 5,
  bookOnly: true,
});
report['publishedAvailabilityVsGate'] = {
  tilingMarketBefore: compact(tilingMarketBefore),
  request: { service: 'tiling', fieldId: 'F-002', acres: 80, crewDays: 8, weekIndex: 0 },
  result: {
    code: overBooking.code,
    data: overBooking.data,
  },
};

// The tool-level weekly pre-check does enforce the published NPC-share-adjusted
// availability. Check the pure booking authority directly for the same week
// with the same context (npcBookedSharePct 54.55) to see whether it does.
const tilingQuote = contractorWeekQuote(seed, 'tiling', 0, 0);
const gateAvailWithNpc = contractorAvailableCrewDays(tilingQuote, {
  contractorScore: 50,
  npcBookedSharePct: 54.55,
});
const pureBooking = bookContractor({
  seed,
  service: 'tiling',
  weekIndex: 0,
  crewDays: 8,
  yearIndex: 0,
  bookedCrewDaysForWeek: () => 0,
  contractorScore: 50,
  npcBookedSharePct: 54.55,
} as any);
report['pureBookContractorContext'] = {
  quote: tilingQuote,
  availableWithNpc: gateAvailWithNpc,
  crewDaysRequested: 8,
  pureBookOk: (pureBooking as any).ok,
  pureBookingCode: (pureBooking as any).code ?? null,
};

console.log(JSON.stringify(report, null, 2));
