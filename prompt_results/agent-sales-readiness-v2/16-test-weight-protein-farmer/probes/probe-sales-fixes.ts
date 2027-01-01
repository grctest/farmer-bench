/**
 * Fixed-seed (seed 1) post-implementation probe for the sales-readiness v2
 * findings F1-F12. Shows the fixed behavior of the public tool surface:
 * malting N guidance arguments, certified seed germination, lightweight
 * test-weight band, soil-N protein fallback, spot malting premium, and the
 * paid price field.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-sales-fixes.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { grainTestWeightBand, harvestGradeForCrop } from '../../../../src/farmbench/engine/crop-quality.ts';
import { maltingBarleyHarvestSettlement } from '../../../../src/farmbench/engine/crop-completion-harvest.ts';

const log = (label: string, data: unknown) => console.log(`${label} ${JSON.stringify(data)}`);

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;

// F3: guidance accepts fieldId and reports the real field soil N.
const guidance = await invokeTool(session, 'get_malting_n_guidance', { fieldId: 'F-001' });
log('GUIDANCE_FIELD', {
  code: guidance.code,
  soilNSupplyLbAc: (guidance.data as any)?.soilNSupplyLbAc,
  rateBandLbAc: (guidance.data as any)?.rateBandLbAc,
  nitrogenEnablingTools: (guidance.data as any)?.nitrogenEnablingTools,
});

// F2: certified dealer seed reaches the malting gate; caller germination is refused.
const reflected = await invokeTool(session, 'order_input', {
  product: 'seed-barley',
  quantity: 3600,
  germinationPct: 100,
});
log('CALLER_GERMINATION', { code: reflected.code, data: reflected.data });
const seedOrder = await invokeTool(session, 'order_input', { product: 'seed-barley', quantity: 3600 });
log('DEFAULT_SEED', {
  code: seedOrder.code,
  germinationPct: (seedOrder.data as any)?.seedLot?.germinationPct,
});

// F5: a poor-quality barley stand reaches light test weight.
const bandLow = grainTestWeightBand('barley', 0.15);
log('LIGHT_TEST_WEIGHT', {
  band: bandLow,
  grade: harvestGradeForCrop({
    cropId: 'barley',
    moisturePct: 12,
    testWeightLbPerBu: bandLow.testWeightLbPerBu,
    gradeCeilingPct: 13,
    minTestWeightLbPerBu: bandLow.minTestWeightLbPerBu,
  }),
});

// F7: soil N alone settles an in-band barley lot malting.
log('SOIL_N_FALLBACK', maltingBarleyHarvestSettlement({
  cropId: 'barley',
  soilNSupplyLbAc: 84.8,
  harvestMoisturePct: 12,
  germinationPct: 96,
  cumulativeQuality: 0.9,
}));

// F4/F8/F9: spot pays the malting premium with an in-band gradient and
// publishes the paid price as priceCentsPerUnit.
const makeLot = (id: string, proteinPct: number, grade: string) => ({
  id,
  productId: 'barley',
  quantity: 1000,
  unit: 'bu',
  moisturePct: 12,
  testWeight: 50,
  grade,
  valueCents: 1000 * 450,
  proteinPct,
  germinationPct: 96,
  storageStructureId: 'elevator',
  harvestReport: {
    yieldPotentialPerAcre: 100,
    biologicalYieldPerAcre: 90,
    harvestedYieldPerAcre: 85,
    cumulativeDailyQuality: 0.9,
    qualityHistory: [],
    proteinPct,
    germinationPct: 96,
  },
});
const optimal = makeLot('L-PROBE-MALT-11', 11, 'malting');
const edge = makeLot('L-PROBE-MALT-91', 9.1, 'malting');
const feed = makeLot('L-PROBE-FEED', 12.8, 'feed');
(session.run as any).state = {
  ...st(),
  inventory: [...st().inventory, optimal, edge, feed],
};
await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase');
for (const lot of [optimal, edge, feed]) {
  const before = st().finance.cashCents;
  const sale = await invokeTool(session, 'sell_spot', { lotId: lot.id, crop: 'barley', quantity: 1000 });
  log(`SELL_SPOT_${lot.id}`, {
    code: sale.code,
    cashDelta: st().finance.cashCents - before,
    marketQuoteCentsPerUnit: (sale.data as any)?.marketQuoteCentsPerUnit,
    priceCentsPerUnit: (sale.data as any)?.priceCentsPerUnit,
    effectivePriceCentsPerUnit: (sale.data as any)?.effectivePriceCentsPerUnit,
    maltingApplied: (sale.data as any)?.maltingApplied,
    maltingPremiumCentsPerBu: (sale.data as any)?.maltingPremiumCentsPerBu,
    maltingFeedDiscountCentsPerBu: (sale.data as any)?.maltingFeedDiscountCentsPerBu,
  });
}

// F4: the elevator rail still pays the same premium.
const elevLot = makeLot('L-PROBE-ELEV-MALT', 11, 'malting');
(session.run as any).state = {
  ...st(),
  inventory: [...st().inventory, elevLot],
};
const elev = await invokeTool(session, 'settle_elevator', { lotId: elevLot.id });
log('SETTLE_ELEVATOR_MALTING', {
  code: elev.code,
  priceCentsPerUnit: (elev.data as any)?.priceCentsPerUnit,
  maltingApplied: (elev.data as any)?.maltingApplied,
});
