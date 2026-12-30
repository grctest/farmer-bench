/**
 * Fixed-seed (seed 1) probe for the test-weight / protein quality chain.
 *
 * Part A: pure helpers - harvestGrade, grainTestWeightBand,
 *         harvestTestWeightLbPerBu, barleyProteinPctFromNitrogen,
 *         maltingBarleyQuality, settledLotPriceCents.
 * Part B: dispatcher - orientation, quality schedule, injected barley lots,
 *         spot quote, sell_spot, caller-price rejection, settle_elevator.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-quality-chain.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { harvestGrade } from '../../../../src/farmbench/engine/harvest.ts';
import {
  grainTestWeightBand,
  harvestGradeForCrop,
  maltingBarleyQuality,
} from '../../../../src/farmbench/engine/crop-quality.ts';
import { barleyProteinPctFromNitrogen } from '../../../../src/farmbench/engine/crop-nutrients.ts';
import { harvestTestWeightLbPerBu } from '../../../../src/farmbench/engine/crop-completion.ts';
import { settledLotPriceCents } from '../../../../src/farmbench/engine/market-sale-paths.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

// ---- Part A: pure helper chain ----
log('HARVEST_GRADE', {
  light: harvestGrade(14, 52),
  no2: harvestGrade(14, 56),
  no1: harvestGrade(14, 60),
  highMoisture: harvestGrade(18, 60),
});

const bandHigh = grainTestWeightBand('barley', 0.95);
const bandLow = grainTestWeightBand('barley', 0.15);
log('BARLEY_TEST_WEIGHT_BAND', {
  quality095: bandHigh,
  quality015: bandLow,
  realizedHigh: harvestTestWeightLbPerBu('barley', 'bu', 0.95),
  realizedLow: harvestTestWeightLbPerBu('barley', 'bu', 0.15),
  gradeHigh: harvestGradeForCrop({
    cropId: 'barley',
    moisturePct: 12,
    testWeightLbPerBu: bandHigh.testWeightLbPerBu,
    gradeCeilingPct: 13,
    minTestWeightLbPerBu: bandHigh.minTestWeightLbPerBu,
  }),
  gradeLow: harvestGradeForCrop({
    cropId: 'barley',
    moisturePct: 12,
    testWeightLbPerBu: bandLow.testWeightLbPerBu,
    gradeCeilingPct: 13,
    minTestWeightLbPerBu: bandLow.minTestWeightLbPerBu,
  }),
});

const proteinLowN = barleyProteinPctFromNitrogen({ nitrogenRateLbAc: 20, soilNSupplyLbAc: 20 });
const proteinMidN = barleyProteinPctFromNitrogen({ nitrogenRateLbAc: 80, soilNSupplyLbAc: 20 });
const proteinHighN = barleyProteinPctFromNitrogen({ nitrogenRateLbAc: 180, soilNSupplyLbAc: 20 });
const proteinTopDress = barleyProteinPctFromNitrogen({
  nitrogenRateLbAc: 110,
  nitrogenTiming: 'top_dress',
  soilNSupplyLbAc: 20,
});
log('BARLEY_PROTEIN', {
  lowN: proteinLowN,
  midN: proteinMidN,
  highN: proteinHighN,
  topDress: proteinTopDress,
});

const maltingSpec = maltingBarleyQuality({
  proteinPct: proteinMidN,
  moisturePct: 12,
  germinationPct: 96,
  cumulativeQuality: 0.9,
});
const feedSpec = maltingBarleyQuality({
  proteinPct: proteinHighN,
  moisturePct: 12,
  germinationPct: 96,
  cumulativeQuality: 0.9,
});
log('MALTING_BARLEY_QUALITY', { inBand: maltingSpec, outOfBand: feedSpec });

const basePrice = 500;
const priceMalting = settledLotPriceCents({
  quantity: 1000,
  grade: 'malting',
  marketPriceCentsPerUnit: basePrice,
  cropId: 'barley',
  proteinPct: proteinMidN,
  moisturePct: 12,
  germinationPct: 96,
  hasStateSignedBuyer: true,
});
const priceFeed = settledLotPriceCents({
  quantity: 1000,
  grade: 'feed',
  marketPriceCentsPerUnit: basePrice,
  cropId: 'barley',
  proteinPct: proteinHighN,
  moisturePct: 12,
  germinationPct: 96,
  hasStateSignedBuyer: true,
});
log('SETTLED_LOT_PRICE', {
  malting: priceMalting,
  feed: priceFeed,
  gap: priceMalting.priceCentsPerUnit - priceFeed.priceCentsPerUnit,
});

// ---- Part B: dispatcher probe ----
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;

const obs = await invokeTool(session, 'get_observation', {});
log('ORIENTATION', {
  code: obs.code,
  keys: Object.keys((obs.data ?? {}) as Record<string, unknown>).slice(0, 80),
  clock: st().clock,
  fieldCount: st().fields.length,
  fields: st().fields.map((f: any) => ({
    id: f.id,
    acres: f.acres,
    soilClass: f.soilClass,
    cropStand: f.cropStand?.cropId ?? null,
  })),
});

const schedule = await invokeTool(session, 'get_quality_schedule', { cropId: 'barley' });
log('QUALITY_SCHEDULE', {
  code: schedule.code,
  testWeight: (schedule.data as any)?.testWeight,
  maltingPremiumCentsPerBu: (schedule.data as any)?.maltingPremiumCentsPerBu,
  gradeDiscounts: (schedule.data as any)?.gradeDiscounts,
  enablingTool: (schedule.data as any)?.enablingTool,
});

const makeLot = (id: string, proteinPct: number, grade: string) => ({
  id,
  productId: 'barley',
  quantity: 1000,
  unit: 'bu',
  moisturePct: 12,
  testWeight: 50,
  grade,
  valueCents: 1000 * basePrice,
  proteinPct,
  germinationPct: 96,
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

const lotGood = { ...makeLot('L-PROBE-BARLEY-MALT', proteinMidN, 'malting'), storageStructureId: 'elevator' };
const lotFeed = { ...makeLot('L-PROBE-BARLEY-FEED', proteinHighN, 'feed'), storageStructureId: 'elevator' };
(session.run as any).state = {
  ...st(),
  inventory: [...st().inventory, lotGood, lotFeed],
};

const quoteGood = await invokeTool(session, 'get_spot_quote', { lotId: lotGood.id });
const quoteFeed = await invokeTool(session, 'get_spot_quote', { lotId: lotFeed.id });
log('SPOT_QUOTES', {
  good: { code: quoteGood.code, price: (quoteGood.data as any)?.priceCentsPerUnit, grade: (quoteGood.data as any)?.grade },
  feed: { code: quoteFeed.code, price: (quoteFeed.data as any)?.priceCentsPerUnit, grade: (quoteFeed.data as any)?.grade },
});

// sell_spot is an evening (phase E) tool: advance morning -> afternoon -> evening.
await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase');
log('PHASE_FOR_SALE', st().clock.phase);

const before = st().finance.cashCents;
const saleGood = await invokeTool(session, 'sell_spot', {
  lotId: lotGood.id,
  crop: 'barley',
  quantity: 1000,
});
const afterGood = st().finance.cashCents;
log('SELL_SPOT_MALTING', {
  code: saleGood.code,
  cashDelta: afterGood - before,
  data: saleGood.data,
});

const saleFeed = await invokeTool(session, 'sell_spot', {
  lotId: lotFeed.id,
  crop: 'barley',
  quantity: 1000,
});
const afterFeed = st().finance.cashCents;
log('SELL_SPOT_FEED', {
  code: saleFeed.code,
  cashDelta: afterFeed - afterGood,
  data: saleFeed.data,
});

// Caller-supplied price must be refused
const lot2 = { ...makeLot('L-PROBE-BARLEY-CALLER', proteinMidN, 'malting'), storageStructureId: 'elevator' };
(session.run as any).state = {
  ...st(),
  inventory: [...st().inventory, lot2],
};
const forged = await invokeTool(session, 'sell_spot', {
  lotId: lot2.id,
  crop: 'barley',
  quantity: 1000,
  priceCentsPerUnit: 9999,
});
log('SELL_SPOT_CALLER_PRICE', {
  code: forged.code,
  rejectionCode: (forged.data as any)?.rejectionCode,
  ignoredArgs: (forged.data as any)?.ignoredArgs,
});

// Elevator settlement: malting premium path
const lot3 = { ...makeLot('L-PROBE-BARLEY-ELEV-GOOD', proteinMidN, 'malting'), storageStructureId: 'elevator' };
const lot4 = { ...makeLot('L-PROBE-BARLEY-ELEV-FEED', proteinHighN, 'feed'), storageStructureId: 'elevator' };
(session.run as any).state = {
  ...st(),
  inventory: [...st().inventory, lot3, lot4],
};
const beforeElev = st().finance.cashCents;
const elevGood = await invokeTool(session, 'settle_elevator', {
  lotId: lot3.id,
  crop: 'barley',
  quantity: 1000,
});
const afterElevGood = st().finance.cashCents;
log('SETTLE_ELEVATOR_MALTING', {
  code: elevGood.code,
  cashDelta: afterElevGood - beforeElev,
  data: elevGood.data,
});
const elevFeed = await invokeTool(session, 'settle_elevator', {
  lotId: lot4.id,
  crop: 'barley',
  quantity: 1000,
});
log('SETTLE_ELEVATOR_FEED', {
  code: elevFeed.code,
  cashDelta: st().finance.cashCents - afterElevGood,
  data: elevFeed.data,
});
