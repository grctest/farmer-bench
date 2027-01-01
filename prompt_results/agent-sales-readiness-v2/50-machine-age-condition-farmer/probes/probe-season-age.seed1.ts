/**
 * Fixed-seed (seed 1) follow-up probe after the report-50 fixes:
 * orientation inputs, NAV-neutral dealer repair, a bounded multi-day clock
 * advance (timed), and calendar-age drift in the shared quote authority.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/50-machine-age-condition-farmer/probes/probe-season-age.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  machineAgeYearsAt,
  machineSaleQuoteCents,
  machineryAuctionQuoteFor,
} from '../../../../src/farmbench/engine/machinery.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: any) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session as any, name, args, `probe-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;

async function boot() {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  return createSession(run);
}

const s1 = await boot();
const obs: any = await call(s1, 'get_observation', {});
const row = obs.data?.sales?.assetSales?.machines?.[0];
console.log(
  'ORIENTATION_INPUTS',
  JSON.stringify({
    rowKeys: Object.keys(row ?? {}),
    engineHours: row?.engineHours,
    fullConditionValueCents: row?.fullConditionValueCents,
    estimatedAgeYears: row?.estimatedAgeYears,
    saleQuoteCents: row?.saleQuoteCents,
  }),
);

const s2 = await boot();
const navBefore = computeNav(stateOf(s2));
const repair: any = await call(s2, 'repair_machine', {
  machineId: 'utility_tractor_75',
  conditionGain: 20,
  vendor: 'dealer',
});
const navAfter = computeNav(stateOf(s2));
console.log(
  'REPAIR_NAV',
  JSON.stringify({
    code: repair.code,
    costCents: repair.data?.costCents,
    valueGainCents: repair.data?.valueGainCents,
    netNavCents: repair.data?.netNavCents,
    navDelta: navAfter.total - navBefore.total,
  }),
);

const s3 = await boot();
const clock0 = stateOf(s3).clock;
const started = Date.now();
const slept: any = await call(s3, 'end_phase', {
  wake_in_days: 5,
  interrupt: 'none',
});
console.log(
  'SLEEP_5_DAYS',
  JSON.stringify({
    code: slept.code,
    simulatedDays: slept.data?.sleep?.simulatedDays,
    wakeInDays: slept.data?.sleep?.requestedDays,
    elapsedMs: Date.now() - started,
    clockAfter: stateOf(s3).clock,
  }),
);

const s4 = await boot();
const clock = stateOf(s4).clock;
const machine = stateOf(s4).machinery.machines.find(
  (m: any) => m.machineId === 'combine_class7',
);
const year0Quote = machineSaleQuoteCents(machine, clock);
const year0Age = machineAgeYearsAt(machine, clock);
const futureClock = { ...clock, yearIndex: clock.yearIndex + 4 };
const year4Quote = machineSaleQuoteCents(machine, futureClock);
const year4Age = machineAgeYearsAt(machine, futureClock);
const auctionYear0 = machineryAuctionQuoteFor(stateOf(s4), machine, '1');
const auctionYear4 = machineryAuctionQuoteFor(
  { ...stateOf(s4), clock: futureClock },
  machine,
  '1',
);
console.log(
  'CALENDAR_AGE',
  JSON.stringify({
    openingStamp: {
      acquisitionYearIndex: machine.acquisitionYearIndex,
      acquisitionDay: machine.acquisitionDay,
    },
    year0Age,
    year4Age,
    year0Quote,
    year4Quote,
    auctionAgingYear0: auctionYear0.agingPct,
    auctionAgingYear4: auctionYear4.agingPct,
    auctionGrossYear0: auctionYear0.grossCents,
    auctionGrossYear4: auctionYear4.grossCents,
  }),
);
