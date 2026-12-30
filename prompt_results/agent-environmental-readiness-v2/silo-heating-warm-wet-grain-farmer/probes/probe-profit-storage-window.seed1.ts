/**
 * Fixed-seed 365-day season probe for the silo-heating warm-wet-grain lens
 * (prompt 66). Stage 5: play a full seed-1 year, harvest a 1,000 bu 22% corn
 * lot into a bin on day 250, and compare a no-action hold against aerated and
 * drying counterfactuals through day 365.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer/probes/probe-profit-storage-window.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import { aerationEquilibriumMoisturePct } from '../../../../src/farmbench/engine/drying.ts';
import { siloHeatingRisk } from '../../../../src/farmbench/engine/storage-logistics.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];

function addHarvestLot(state: FarmState, withWetClock: boolean): FarmState {
  const wetClock = withWetClock
    ? { wetHoldingHours: 0, wetHoldingLimitHours: 72 }
    : {};
  return {
    ...state,
    clock: { ...state.clock, day: 250, phase: 'morning', ticks: 249 * 4 },
    structures: [
      ...state.structures,
      {
        id: 'BIN-250',
        name: 'Harvest bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [
      {
        id: 'LOT-250',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct: 22,
        grade: 'US No. 1',
        storageStructureId: 'BIN-250',
        grainTemperatureC: 25,
        ...wetClock,
        storageQuality: {
          cropId: 'corn',
          handlingClass: 'grain',
          moisturePct: 22,
          storedYearIndex: 0,
          storedDay: 250,
          storageLossPct: 0,
        },
      },
    ] as FarmState['inventory'],
  };
}

type Policy =
  | 'hold-wet'
  | 'aerate-when-heating'
  | 'weather-aeration'
  | 'dry-at-harvest'
  | 'dry-no-wet-clock';

function noticeBu(message: string): number {
  const m = /prices ([\d.]+) bu/.exec(message);
  return m === null ? 0 : Number(m[1]);
}
function heatingLedgerTotal(s: FarmState): { cents: number; postings: number } {
  let cents = 0;
  let postings = 0;
  for (const posting of s.ledger.postings as any[]) {
    if (typeof posting.memo === 'string' && posting.memo.includes(':heating:')) {
      postings += 1;
      for (const entry of posting.entries as any[]) {
        if (entry.direction === 'debit') cents += entry.amountCents;
      }
    }
  }
  return { cents, postings };
}

interface Trace {
  policy: Policy;
  actionCodes: Record<string, number>;
  firstActionError?: unknown;
  actions: number;
  spendCents: number;
  moistureEnd: number | null;
  quantityEnd: number;
  wetHoursEnd: number | null;
  siloHeatingNoticeCount: number;
  siloHeatingNoticeBu: number;
  heatingLedgerCents: number;
  saleCode: string | null;
  saleNetCents: number;
  netOfSpendCents: number;
}

async function runPolicy(policy: Policy): Promise<Trace> {
  let state: FarmState = { ...run.state, clock: { ...run.state.clock, day: 1, phase: 'morning', ticks: 0 } };
  for (let day = 1; day <= 249; day++) {
    state = { ...state, clock: { ...state.clock, day, phase: 'night', ticks: (day - 1) * 4 + 3 } };
    state = runTick(state, market, { seed }, undefined, { validate: false });
  }
  state = addHarvestLot(
    { ...state, clock: { ...state.clock, day: 250, phase: 'morning', ticks: 249 * 4 } },
    policy !== 'dry-no-wet-clock',
  );

  const actionCodes: Record<string, number> = {};
  let actions = 0;
  let spendCents = 0;
  let firstActionError: unknown;

  for (let day = 250; day <= 365; day++) {
    const lot: any = state.inventory.find((l) => l.id === 'LOT-250');
    if (lot === undefined || lot.quantity <= 0) break;

    let toolArgs: Record<string, unknown> | null = null;
    if (policy === 'aerate-when-heating') {
      if (
        siloHeatingRisk(
          lot.moisturePct,
          lot.grainTemperatureC ?? 25,
          lot.wetHoldingHours ?? 0,
          lot.storageQuality?.handlingClass === 'oilseed',
        )
      ) {
        toolArgs = { action: 'aerate', lotId: 'LOT-250', airflowHours: 24 };
      }
    } else if (policy === 'weather-aeration') {
      const weather = weatherForRunDay({ seed, yearIndex: 0, day });
      const eq = aerationEquilibriumMoisturePct(
        (weather.tMinC + weather.tMaxC) / 2,
        weather.relativeHumidityPct,
      );
      if (eq < lot.moisturePct - 0.5) {
        toolArgs = { action: 'aerate', lotId: 'LOT-250', airflowHours: 24 };
      }
    } else if (policy === 'dry-at-harvest' || policy === 'dry-no-wet-clock') {
      if (day === 250) {
        toolArgs = { action: 'dry', lotId: 'LOT-250', targetMoisturePct: 15 };
      }
    }

    if (toolArgs !== null) {
      const session = createSession({ ...run, state });
      const cashBefore = session.run.state.finance.cashCents;
      const r = await invokeTool(session, 'manage_storage', toolArgs);
      actionCodes[r.code] = (actionCodes[r.code] ?? 0) + 1;
      actions += 1;
      if (r.code !== 'OK' && firstActionError === undefined) {
        firstActionError = r.data;
      }
      spendCents += cashBefore - session.run.state.finance.cashCents;
      state = session.run.state;
    }

    state = { ...state, clock: { ...state.clock, day, phase: 'night', ticks: (day - 1) * 4 + 3 } };
    state = runTick(state, market, { seed }, undefined, { validate: false });
  }

  const lot: any = state.inventory.find((l) => l.id === 'LOT-250');
  const notices = (state.notices as any[]).filter((n) => n.code === 'SILO_HEATING');
  const ledger = heatingLedgerTotal(state);
  const endState: FarmState = {
    ...state,
    clock: { ...state.clock, yearIndex: 0, day: 365, phase: 'evening', ticks: 365 * 4 - 2 },
  };
  const session = createSession({ ...run, state: endState });
  const cashBefore = session.run.state.finance.cashCents;
  const quantity = Math.max(1, Math.floor(lot?.quantity ?? 0));
  const sale = await invokeTool(session, 'sell_spot', {
    crop: 'corn',
    lotId: 'LOT-250',
    quantity,
  });
  return {
    policy,
    actionCodes,
    ...(firstActionError === undefined ? {} : { firstActionError }),
    actions,
    spendCents,
    moistureEnd: typeof lot?.moisturePct === 'number' ? lot.moisturePct : null,
    quantityEnd: lot?.quantity ?? 0,
    wetHoursEnd: typeof lot?.wetHoldingHours === 'number' ? lot.wetHoldingHours : null,
    siloHeatingNoticeCount: notices.length,
    siloHeatingNoticeBu: notices.reduce((t, n) => t + noticeBu(String(n.message ?? '')), 0),
    heatingLedgerCents: ledger.cents,
    saleCode: sale.code,
    saleNetCents: session.run.state.finance.cashCents - cashBefore,
    netOfSpendCents: session.run.state.finance.cashCents - cashBefore - spendCents,
  };
}

const out: Record<string, unknown> = { seed, harvestDay: 250, settleDay: 365 };
for (const policy of [
  'hold-wet',
  'aerate-when-heating',
  'weather-aeration',
  'dry-at-harvest',
  'dry-no-wet-clock',
] as Policy[]) {
  out[policy] = await runPolicy(policy);
}
const hold = out['hold-wet'] as Trace;
const weatherAer = out['weather-aeration'] as Trace;
const heatingAer = out['aerate-when-heating'] as Trace;
const dryNoClock = out['dry-no-wet-clock'] as Trace;
out.comparison = {
  weatherAerationMinusHoldQuantityBu: weatherAer.quantityEnd - hold.quantityEnd,
  weatherAerationMinusHoldNetCents: weatherAer.netOfSpendCents - hold.netOfSpendCents,
  heatingAerationMinusHoldQuantityBu: heatingAer.quantityEnd - hold.quantityEnd,
  heatingAerationMinusHoldNetCents: heatingAer.netOfSpendCents - hold.netOfSpendCents,
  dryNoWetClockMinusHoldQuantityBu: dryNoClock.quantityEnd - hold.quantityEnd,
  dryNoWetClockMinusHoldNetCents: dryNoClock.netOfSpendCents - hold.netOfSpendCents,
};
console.log(JSON.stringify(out, null, 2));
