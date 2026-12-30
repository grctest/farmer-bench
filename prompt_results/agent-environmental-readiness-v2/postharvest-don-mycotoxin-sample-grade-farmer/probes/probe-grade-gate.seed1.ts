/**
 * Fixed-seed probe for stage 4 of the postharvest DON mycotoxin sample-grade
 * farmer lens (prompt 63): does crossing the sample-grade threshold force
 * `sample` at every outlet (spot, elevator, direct, Night limit order), and
 * does a caller lot grade label survive the gate?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer/probes/probe-grade-gate.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { spotQuoteForLot } from '../../../../src/farmbench/engine/markets.ts';
import { settleLimitOrdersNight } from '../../../../src/farmbench/engine/market-system.ts';
import {
  effectiveGradeForLot,
  mycotoxinRiskIndex,
} from '../../../../src/farmbench/engine/drying.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });

type LotOverrides = Record<string, unknown>;

function makeLot(overrides: LotOverrides = {}): FarmState['inventory'][number] {
  return {
    id: 'LOT-SAMPLE',
    productId: 'winter_wheat',
    quantity: 100,
    unit: 'bu',
    valueCents: 0,
    moisturePct: 16,
    grade: 'US No. 1',
    storageStructureId: 'elevator',
    storageQuality: {
      cropId: 'winter_wheat',
      handlingClass: 'grain',
      moisturePct: 16,
      storedYearIndex: 0,
      storedDay: 250,
      storageLossPct: 0,
    },
    grainTemperatureC: 30,
    wetHoldingHours: 60,
    wetHoldingLimitHours: 72,
    ...overrides,
  } as FarmState['inventory'][number];
}

function stateWith(
  lotOverrides: LotOverrides = {},
  phase: 'evening' | 'morning' = 'evening',
): FarmState {
  return {
    ...run.state,
    clock: {
      ...run.state.clock,
      day: 300,
      yearIndex: 0,
      phase,
      ticks: (300 - 1) * 4 + (phase === 'evening' ? 2 : 0),
    },
    inventory: [makeLot(lotOverrides)],
  } as FarmState;
}

async function sellCase(
  label: string,
  tool: string,
  args: Record<string, unknown>,
  overrides: LotOverrides = {},
) {
  const state = stateWith(overrides);
  const session = createSession({ ...run, state });
  const cashBefore = session.run.state.finance.cashCents;
  const result = await invokeTool(session, tool, args);
  const data = result.data as Record<string, unknown>;
  return {
    label,
    code: result.code,
    grade: data['grade'] ?? null,
    mycotoxinRisk: data['mycotoxinRisk'] ?? null,
    mycotoxinSuspect: data['mycotoxinSuspect'] ?? null,
    effectivePriceCentsPerUnit:
      data['effectivePriceCentsPerUnit'] ?? data['priceCentsPerUnit'] ?? null,
    netRevenueCents: data['netRevenueCents'] ?? data['revenueCents'] ?? null,
    cashDeltaCents: session.run.state.finance.cashCents - cashBefore,
    refusal: data['refusal'] ?? data['reason'] ?? null,
  };
}

const storageSample: LotOverrides = {
  moisturePct: 16,
  grainTemperatureC: 30,
  wetHoldingHours: 60,
  wetHoldingLimitHours: 72,
  grade: 'US No. 1',
};
const donSample: LotOverrides = { donRiskPct: 60, grade: 'US No. 1' };
const barleyDonSample: LotOverrides = {
  productId: 'barley',
  moisturePct: 12,
  grainTemperatureC: 15,
  wetHoldingHours: 0,
  wetHoldingLimitHours: 0,
  donRiskPct: 60,
  grade: 'malting',
};

const outletResults = [
  await sellCase('wheat storage-sample at sell_spot', 'sell_spot', {
    crop: 'winter_wheat',
    lotId: 'LOT-SAMPLE',
    quantity: 100,
  }, storageSample),
  await sellCase('wheat storage-sample at settle_elevator', 'settle_elevator', {
    lotId: 'LOT-SAMPLE',
  }, storageSample),
  await sellCase('wheat storage-sample at sell_direct (direct_csa)', 'sell_direct', {
    channel: 'direct_csa',
    crop: 'winter_wheat',
    lotId: 'LOT-SAMPLE',
    quantity: 100,
  }, storageSample),
  await sellCase('wheat don-sample at sell_spot', 'sell_spot', {
    crop: 'winter_wheat',
    lotId: 'LOT-SAMPLE',
    quantity: 100,
  }, donSample),
  await sellCase('wheat don-sample at settle_elevator', 'settle_elevator', {
    lotId: 'LOT-SAMPLE',
  }, donSample),
  await sellCase('wheat don-sample at sell_direct (direct_csa)', 'sell_direct', {
    channel: 'direct_csa',
    crop: 'winter_wheat',
    lotId: 'LOT-SAMPLE',
    quantity: 100,
  }, donSample),
  await sellCase('barley don-sample at sell_spot', 'sell_spot', {
    crop: 'barley',
    lotId: 'LOT-SAMPLE',
    quantity: 100,
  }, barleyDonSample),
  await sellCase('barley don-sample at settle_elevator', 'settle_elevator', {
    lotId: 'LOT-SAMPLE',
  }, barleyDonSample),
];

// Night limit-order fill: does the same gate price the resting order?
const limitState = stateWith({ ...storageSample });
const limitSession = createSession({ ...run, state: limitState });
const placed = await invokeTool(limitSession, 'place_limit_order', {
  crop: 'winter_wheat',
  lotId: 'LOT-SAMPLE',
  quantity: 100,
  priceCents: 500,
  expiryDay: 310,
});
let limitAfter = limitSession.run.state;
limitAfter = {
  ...limitAfter,
  clock: {
    ...limitAfter.clock,
    day: 300,
    phase: 'night',
    ticks: (300 - 1) * 4 + 3,
  },
};
const cashBeforeLimit = limitAfter.finance.cashCents;
const filled = settleLimitOrdersNight(
  limitAfter,
  limitAfter.clock,
  catalog.grainHandling,
);
const limitNotice = filled.notices.find((notice) =>
  notice.code.startsWith('LIMIT_'),
);
const limitResult = {
  placedCode: placed.code,
  fillNotice: limitNotice ?? null,
  cashDeltaCents: filled.finance.cashCents - cashBeforeLimit,
  remainingLots: filled.inventory.length,
};

// Compare what the engine quote says vs what spot actually pays for a lot
// whose persisted grade is worse than sample (smoke_damaged) and whose storage
// risk crosses the threshold.
const smokeLot = makeLot({
  grade: 'smoke_damaged',
  moisturePct: 16,
  grainTemperatureC: 30,
  wetHoldingHours: 60,
  wetHoldingLimitHours: 72,
});
const smokeState = stateWith({
  grade: 'smoke_damaged',
  moisturePct: 16,
  grainTemperatureC: 30,
  wetHoldingHours: 60,
  wetHoldingLimitHours: 72,
});
const quote = spotQuoteForLot(smokeState, 'LOT-SAMPLE');
const smokeSpot = await sellCase(
  'smoke_damaged + sample-risk at sell_spot',
  'sell_spot',
  { crop: 'winter_wheat', lotId: 'LOT-SAMPLE', quantity: 100 },
  {
    grade: 'smoke_damaged',
    moisturePct: 16,
    grainTemperatureC: 30,
    wetHoldingHours: 60,
    wetHoldingLimitHours: 72,
  },
);

// Explicit caller-grade attempt on the sale call: confirm a caller label is
// never able to clear the state-derived sample grade.
const callerLabel = await sellCase(
  'caller-supplied grade label attempt',
  'sell_spot',
  {
    crop: 'winter_wheat',
    lotId: 'LOT-SAMPLE',
    quantity: 100,
    grade: 'US No. 1',
    priceCentsPerUnit: 999,
  },
  storageSample,
);

console.log(
  JSON.stringify(
    {
      seed,
      inputLot: {
        moisturePct: 16,
        grainTemperatureC: 30,
        wetHoldingHours: 60,
        riskIndex: mycotoxinRiskIndex(16, 30, 60, {
          donRiskPct: undefined,
        }),
        effectiveGrade: effectiveGradeForLot(smokeLot),
      },
      outletResults,
      limitOrder: limitResult,
      smokeUpgradeMismatch: {
        engineQuoteGrade: quote.grade,
        engineQuotePrice: quote.priceCentsPerUnit,
        actualSpotGrade: smokeSpot.grade,
        actualSpotPrice: smokeSpot.effectivePriceCentsPerUnit,
      },
      callerLabelAttempt: callerLabel,
    },
    null,
    2,
  ),
);
