/**
 * Fixed-seed (seed 1) probe: machine age / condition / repair / NAV.
 *
 * Orientation -> sale forged price -> dealer repair NAV -> yard repair NAV ->
 * age proxy helpers -> opening-fleet stamps.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/50-machine-age-condition-farmer/probes/probe-age-condition.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  machineAgeYears,
  machineAgeYearsAt,
  realisticResaleValueCents,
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

// 1. Orientation: observation vs. status tool
const s1 = await boot();
const obs: any = await call(s1, 'get_observation', {});
console.log(
  'ORIENTATION',
  JSON.stringify({
    salesKeys: Object.keys(obs.data?.sales ?? {}),
    machineRows: (obs.data?.sales?.assetSales?.machines ?? []).slice(0, 2),
    observationHasEngineHours: JSON.stringify(obs.data ?? {}).includes(
      'engineHours',
    ),
  }),
);

// 2. Forged price rejected; engine quote settles
const navBeforeSale = computeNav(stateOf(s1));
const sell: any = await call(s1, 'sell_machine', {
  machineId: 'chisel_plow_12ft',
  priceCents: 999999999,
});
const navAfterSale = computeNav(stateOf(s1));
console.log(
  'SELL_FORGED',
  JSON.stringify({
    code: sell.code,
    ignoredArgs: sell.data?.ignoredArgs,
    grossCents: sell.data?.grossCents,
    proceedsCents: sell.data?.proceedsCents,
    navDelta: navAfterSale.total - navBeforeSale.total,
    machineryDelta: navAfterSale.machinery - navBeforeSale.machinery,
  }),
);

// 3. Dealer repair moves NAV upward (quote priced off current resale)
const s2 = await boot();
const navBeforeRepair = computeNav(stateOf(s2));
const repair: any = await call(s2, 'repair_machine', {
  machineId: 'utility_tractor_75',
  conditionGain: 40,
  vendor: 'dealer',
});
const navAfterRepair = computeNav(stateOf(s2));
console.log(
  'DEALER_REPAIR',
  JSON.stringify({
    code: repair.code,
    costCents: repair.data?.costCents,
    valueGainCents: repair.data?.valueGainCents,
    netNavCents: repair.data?.netNavCents,
    navDelta: navAfterRepair.total - navBeforeRepair.total,
    machineryDelta: navAfterRepair.machinery - navBeforeRepair.machinery,
    fullConditionValueCents: repair.data?.valueBasisCents,
  }),
);

// 4. Age proxy helpers
const s3 = await boot();
const m = stateOf(s3).machinery.machines.find(
  (x: any) => x.machineId === 'row_crop_tractor_150',
);
const stamped = { ...m, acquisitionYearIndex: 0, acquisitionDay: 1 };
console.log(
  'AGE_PROXY',
  JSON.stringify({
    openingMachineHasStamp:
      m.acquisitionYearIndex !== undefined && m.acquisitionDay !== undefined,
    hours: m.engineHours,
    hoursProxyAge: machineAgeYears(m.engineHours),
    stampedAgeYear0: machineAgeYearsAt(stamped, { yearIndex: 0, day: 1 }),
    stampedAgeYear3: machineAgeYearsAt(stamped, { yearIndex: 3, day: 1 }),
    quoteUnstamped: realisticResaleValueCents(m, m.condition),
    quoteStampedYear0: realisticResaleValueCents(stamped, m.condition, {
      yearIndex: 0,
      day: 1,
    }),
    quoteStampedYear3: realisticResaleValueCents(stamped, m.condition, {
      yearIndex: 3,
      day: 1,
    }),
  }),
);
