/**
 * Fixed-seed 365-day season probe for the silo-heating warm-wet-grain lens
 * (prompt 66). Stage 5: does a warm wet year show a real bushel loss versus an
 * aerated counterfactual, and does the (proposed) event gate match the risk
 * predicate?
 *
 * Seed 1. Lot is a 1,000 bu 22% corn lot at 25 C with a 30/72 h wet clock,
 * stored in a probe bin from day 1 to day 365. Each policy then settles through
 * the public `sell_spot` dispatcher on day 365.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer/probes/probe-profit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  SILO_HEATING_EVENT_PROPOSAL,
  SILO_HEATING_GRAIN_THRESHOLDS,
  SILO_HEATING_OILSEED_THRESHOLDS,
  siloHeatingRisk,
} from '../../../../src/farmbench/engine/storage-logistics.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];

function initialLot(): FarmState {
  return {
    ...run.state,
    clock: { ...run.state.clock, day: 1, phase: 'morning', ticks: 0 },
    structures: [
      ...run.state.structures,
      {
        id: 'BIN-365',
        name: 'Season bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [
      {
        id: 'LOT-365',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct: 22,
        grade: 'US No. 1',
        storageStructureId: 'BIN-365',
        grainTemperatureC: 25,
        wetHoldingHours: 30,
        wetHoldingLimitHours: 72,
        storageQuality: {
          cropId: 'corn',
          handlingClass: 'grain',
          moisturePct: 22,
          storedYearIndex: 0,
          storedDay: 1,
          storageLossPct: 0,
        },
      },
    ] as FarmState['inventory'],
  };
}

type Policy = 'hold-wet' | 'aerate-when-heating' | 'dry-at-day-1';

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
  heatingLedgerPostings: number;
  saleCode: string | null;
  saleNetCents: number;
  netOfSpendCents: number;
  gradeEnd: string | null;
}

function noticeBu(message: string): number {
  const match = /prices ([\d.]+) bu/.exec(message);
  return match === null ? 0 : Number(match[1]);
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

async function runPolicy(policy: Policy): Promise<Trace> {
  let state = initialLot();
  const actionCodes: Record<string, number> = {};
  let actions = 0;
  let spendCents = 0;
  let firstActionError: unknown;

  for (let day = 1; day <= 365; day++) {
    const lot = state.inventory.find((l) => l.id === 'LOT-365');
    if (lot === undefined || lot.quantity <= 0) break;

    const shouldAct =
      policy === 'aerate-when-heating'
        ? siloHeatingRisk(
            lot.moisturePct ?? 0,
            lot.grainTemperatureC ?? 25,
            lot.wetHoldingHours ?? 0,
            lot.storageQuality?.handlingClass === 'oilseed',
          )
        : policy === 'dry-at-day-1' && day === 1;

    if (shouldAct) {
      const session = createSession({ ...run, state });
      const cashBefore = session.run.state.finance.cashCents;
      const r = await invokeTool(
        session,
        'manage_storage',
        policy === 'dry-at-day-1'
          ? { action: 'dry', lotId: 'LOT-365', targetMoisturePct: 15 }
          : { action: 'aerate', lotId: 'LOT-365', airflowHours: 24 },
      );
      actionCodes[r.code] = (actionCodes[r.code] ?? 0) + 1;
      actions += 1;
      if (r.code !== 'OK' && firstActionError === undefined) {
        firstActionError = r.data;
      }
      spendCents += cashBefore - session.run.state.finance.cashCents;
      state = session.run.state;
    }

    state = {
      ...state,
      clock: { ...state.clock, day, phase: 'night', ticks: (day - 1) * 4 + 3 },
    };
    state = runTick(state, market, { seed }, undefined, { validate: false });
  }

  const lot: any = state.inventory.find((l) => l.id === 'LOT-365');
  const notices = (state.notices as any[]).filter(
    (n) => n.code === 'SILO_HEATING',
  );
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
    lotId: 'LOT-365',
    quantity,
  });
  const saleNet = session.run.state.finance.cashCents - cashBefore;
  return {
    policy,
    actionCodes,
    ...(firstActionError === undefined ? {} : { firstActionError }),
    actions,
    spendCents,
    moistureEnd:
      typeof lot?.moisturePct === 'number' ? lot.moisturePct : null,
    quantityEnd: lot?.quantity ?? 0,
    wetHoursEnd:
      typeof lot?.wetHoldingHours === 'number' ? lot.wetHoldingHours : null,
    siloHeatingNoticeCount: notices.length,
    siloHeatingNoticeBu: notices.reduce(
      (total, n) => total + noticeBu(String(n.message ?? '')),
      0,
    ),
    heatingLedgerCents: ledger.cents,
    heatingLedgerPostings: ledger.postings,
    saleCode: sale.code,
    saleNetCents: saleNet,
    netOfSpendCents: saleNet - spendCents,
    gradeEnd: lot?.grade ?? null,
  };
}

const out: Record<string, unknown> = {
  seed,
  window: { startDay: 1, endDay: 365 },
  eventWiring: {
    siloHeatingInEventsCatalog: (catalog.events.events as any[]).some(
      (e) => e.id === 'silo_heating',
    ),
    proposal: SILO_HEATING_EVENT_PROPOSAL,
    proposalGrainGateMatchesRisk: SILO_HEATING_EVENT_PROPOSAL.rollRule
      .moisturePctAbove === SILO_HEATING_GRAIN_THRESHOLDS.moisturePctAbove &&
      SILO_HEATING_EVENT_PROPOSAL.rollRule.temperatureCAbove ===
        SILO_HEATING_GRAIN_THRESHOLDS.temperatureCAbove &&
      SILO_HEATING_EVENT_PROPOSAL.rollRule.holdingHoursAbove ===
        SILO_HEATING_GRAIN_THRESHOLDS.holdingHoursAbove,
    proposalOilseedGateMatchesRisk:
      SILO_HEATING_EVENT_PROPOSAL.rollRule.oilseedGate.moisturePctAbove ===
        SILO_HEATING_OILSEED_THRESHOLDS.moisturePctAbove &&
      SILO_HEATING_EVENT_PROPOSAL.rollRule.oilseedGate.temperatureCAbove ===
        SILO_HEATING_OILSEED_THRESHOLDS.temperatureCAbove &&
      SILO_HEATING_EVENT_PROPOSAL.rollRule.oilseedGate.holdingHoursAbove ===
        SILO_HEATING_OILSEED_THRESHOLDS.holdingHoursAbove,
  },
};

out.holdWet = await runPolicy('hold-wet');
out.aerateWhenHeating = await runPolicy('aerate-when-heating');
out.dryAtDay1 = await runPolicy('dry-at-day-1');

const hold = out.holdWet as Trace;
const aer = out.aerateWhenHeating as Trace;
const dry = out.dryAtDay1 as Trace;
out.comparison = {
  aerateMinusHoldQuantityBu: aer.quantityEnd - hold.quantityEnd,
  aerateMinusHoldSaleCents: aer.saleNetCents - hold.saleNetCents,
  aerateMinusHoldNetCents: aer.netOfSpendCents - hold.netOfSpendCents,
  holdHeatingNoticeBu: hold.siloHeatingNoticeBu,
  aerateHeatingNoticeBu: aer.siloHeatingNoticeBu,
  holdHeatingLedgerCents: hold.heatingLedgerCents,
  aerateHeatingLedgerCents: aer.heatingLedgerCents,
  dryMinusHoldQuantityBu: dry.quantityEnd - hold.quantityEnd,
};

console.log(JSON.stringify(out, null, 2));
