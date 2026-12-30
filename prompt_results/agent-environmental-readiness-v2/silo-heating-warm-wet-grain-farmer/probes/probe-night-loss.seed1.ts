/**
 * Fixed-seed probe for the silo-heating warm-wet-grain lens (prompt 66).
 * Stage 3: does the Night pass debit bushels once per affected night through
 * `siloHeatingLossBu` rather than emitting a notice-only alert? Also verifies
 * the grain/oilseed threshold, the recorded grain-temperature read and the
 * provisional 25 C fallback for unmeasured lots.
 *
 * Uses the public dispatcher for reads and the real market Night pass.
 * Run: bun prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer/probes/probe-night-loss.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  SILO_HEATING_LOSS_RATE_PER_DAY,
  siloHeatingLossBu,
  siloHeatingRisk,
} from '../../../../src/farmbench/engine/storage-logistics.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];

function makeLot(
  id: string,
  productId: string,
  overrides: Record<string, unknown>,
): FarmState['inventory'][number] {
  return {
    id,
    productId,
    quantity: 1000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct: 22,
    grade: 'US No. 1',
    storageStructureId: 'BIN-66',
    storageQuality: {
      cropId: productId,
      handlingClass: productId === 'canola' ? 'oilseed' : 'grain',
      moisturePct: 22,
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0,
    },
    ...overrides,
  } as FarmState['inventory'][number];
}

const lots = [
  makeLot('LOT-GRAIN-WET', 'corn', {
    grainTemperatureC: 25,
    wetHoldingHours: 30,
    wetHoldingLimitHours: 72,
  }),
  // Same wetness/hours but cold recorded grain: below the 20 C gate -> no heating.
  makeLot('LOT-GRAIN-COLD', 'corn', {
    grainTemperatureC: 15,
    wetHoldingHours: 30,
    wetHoldingLimitHours: 72,
  }),
  // No recorded grain temperature: the 25 C provisional fallback applies.
  makeLot('LOT-GRAIN-UNMEASURED', 'corn', {
    wetHoldingHours: 30,
    wetHoldingLimitHours: 72,
  }),
  // Oilseed borderline: oilseed gate fires, grain gate would not.
  makeLot('LOT-OILSEED', 'canola', {
    moisturePct: 18,
    grainTemperatureC: 18,
    wetHoldingHours: 18,
    wetHoldingLimitHours: 48,
    storageQuality: {
      cropId: 'canola',
      handlingClass: 'oilseed',
      moisturePct: 18,
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0,
    },
  }),
  // Dry control.
  makeLot('LOT-DRY', 'corn', {
    moisturePct: 14,
    grainTemperatureC: 20,
  }),
];

let state: FarmState = {
  ...run.state,
  clock: { ...run.state.clock, day: 1, phase: 'morning', ticks: 0 },
  structures: [
    ...run.state.structures,
    {
      id: 'BIN-66',
      name: 'Probe bin',
      capacity: 20_000,
      capacityUnit: 'bu',
      condition: 95,
      resaleValueCents: 50_000,
    },
  ],
  inventory: lots,
};

function heatingNotices(s: FarmState): any[] {
  return s.notices.filter((n: any) => n.code === 'SILO_HEATING');
}

function heatingLedger(s: FarmState): any[] {
  return s.ledger.postings.filter(
    (p: any) =>
      typeof p.memo === 'string' && p.memo.includes(':heating:'),
  );
}

function snapshot(s: FarmState) {
  return {
    day: s.clock.day,
    phase: s.clock.phase,
    lots: s.inventory.map((l: any) => ({
      id: l.id,
      quantity: l.quantity,
      moisturePct: l.moisturePct,
      wetHoldingHours: l.wetHoldingHours,
      wetHoldingLimitHours: l.wetHoldingLimitHours,
      grainTemperatureC: l.grainTemperatureC ?? null,
      grade: l.grade,
      storageLossPct: l.storageQuality?.storageLossPct ?? null,
    })),
    siloHeatingNotices: heatingNotices(s).map((n: any) => ({
      id: n.id,
      code: n.code,
      message: n.message,
      realizedLossCents: n.realizedLossCents,
      enablingTool: n.enablingTool,
    })),
    heatingLedger: heatingLedger(s).map((p: any) => ({
      id: p.id,
      memo: p.memo,
      entries: p.entries,
    })),
  };
}

const before = snapshot(state);
const expectedLoss = siloHeatingLossBu(1000, 1, SILO_HEATING_LOSS_RATE_PER_DAY, 1);

// Night 1 at day 1.
state = {
  ...state,
  clock: { ...state.clock, day: 1, phase: 'night', ticks: 3 },
};
const night1 = runTick(state, market, { seed }, undefined, { validate: false });
const afterNight1 = snapshot(night1);

// Night 2 at day 2: heating must debit again, once for that night only.
const night2Input: FarmState = {
  ...night1,
  clock: { ...night1.clock, day: 2, phase: 'night', ticks: 7 },
};
const night2 = runTick(night2Input, market, { seed }, undefined, { validate: false });
const afterNight2 = snapshot(night2);

const out = {
  seed,
  lossRatePerDay: SILO_HEATING_LOSS_RATE_PER_DAY,
  expectedOneNightHeatingBuFor1000: expectedLoss,
  thresholdsAtState: {
    grainWet: siloHeatingRisk(22, 25, 30, false),
    grainCold: siloHeatingRisk(22, 15, 30, false),
    grainFallback25: siloHeatingRisk(22, 25, 30, false),
    oilseedBorderline: siloHeatingRisk(18, 18, 18, true),
    oilseedAsGrain: siloHeatingRisk(18, 18, 18, false),
  },
  before,
  afterNight1,
  afterNight2,
  night1QuantityDeltaByLot: Object.fromEntries(
    before.lots.map((l, i) => [
      l.id,
      l.quantity - (afterNight1.lots[i]?.quantity ?? l.quantity),
    ]),
  ),
  night2QuantityDeltaByLot: Object.fromEntries(
    afterNight1.lots.map((l, i) => [
      l.id,
      l.quantity - (afterNight2.lots[i]?.quantity ?? l.quantity),
    ]),
  ),
};

console.log(JSON.stringify(out, null, 2));
