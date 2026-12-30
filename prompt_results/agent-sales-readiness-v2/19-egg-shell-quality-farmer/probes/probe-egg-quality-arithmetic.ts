/**
 * Fixed-seed (seed 1) egg shell-quality arithmetic probe.
 *
 * Pure helpers first, then two 2-day dispatcher legs (confinement vs range)
 * and a synthetic shell-grade sale comparison through `sell_product`.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-quality-arithmetic.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  eggPremiumMultiplierFor,
  HOUSING_GUIDE_MATRIX,
} from '../../../../src/farmbench/engine/housing.ts';
import { gradeMultiplier } from '../../../../src/farmbench/engine/market-sale-paths.ts';
import { RANGE_EGG_PREMIUM_PCT } from '../../../../src/farmbench/engine/grazing.ts';
import { eggShellQualityMultiplier } from '../../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

const advanceDay = async (session: any) => {
  for (let i = 0; i < 4; i += 1) {
    session.run = endPhase(
      session.run,
      session.systems,
      session.expectedSystems,
      { validate: false },
    );
  }
  session.roundsUsed = 0;
  session.failureCounts = new Map();
  session.lockedCalls = new Set();
  session.idempotency = new Map();
};

// ---- Part A: pure tables ----
log('HOUSING_MATRIX', {
  freerange: HOUSING_GUIDE_MATRIX.freerange,
  confinement: HOUSING_GUIDE_MATRIX.confinement,
});
log('EGG_PREMIUM_FOR', {
  freerange: eggPremiumMultiplierFor('freerange'),
  confinement: eggPremiumMultiplierFor('confinement'),
  RANGE_EGG_PREMIUM_PCT,
});
log('GRADE_MULTIPLIERS', {
  A: gradeMultiplier('A'),
  'free-range A': gradeMultiplier('free-range A'),
  B: gradeMultiplier('B'),
  C: gradeMultiplier('C'),
});

// ---- Part B: two dispatcher legs, confinement vs range ----
const runLeg = async (kind: 'freerange' | 'confinement') => {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const st = () => session.run.state as any;
  const call = async (name: string, args: Record<string, unknown> = {}) =>
    invokeTool(session, name, args);
  const herd = () => st().livestock.find((h: any) => h.speciesId === 'layer');
  if (kind === 'freerange') {
    const housing = await call('create_housing', { kind, capacityHead: 100 });
    await call('move_herd', {
      herdId: herd().id,
      housingId: housing.data?.housingId,
    });
  }
  await call('manage_poultry', { action: 'register', herdId: herd().id });
  const order = await call('order_input', { product: 'layer-ration', quantity: 100 });
  (session as any).roundsUsed = 0;
  for (let d = 0; d < 2; d += 1) {
    const h = herd();
    const lot = st().inventory.find(
      (l: any) => l.productId === 'layer-ration' && l.quantity > 0,
    );
    if (lot !== undefined) {
      await call('manage_livestock', {
        action: 'feed',
        herdId: h.id,
        inventoryLotId: lot.id,
        quantityKg: Math.min(lot.quantity, Math.ceil(h.head * 0.11)),
      });
      (session as any).roundsUsed = 0;
    }
    const fillL = Math.max(
      0,
      Math.floor(Math.round(h.head * 0.25 * 100) / 100 - Math.max(0, h.waterReserveL ?? 0) + 1e-9),
    );
    if (fillL > 0) {
      await call('manage_livestock', { action: 'water', herdId: h.id, quantityL: fillL });
      (session as any).roundsUsed = 0;
    }
    await advanceDay(session as any);
  }
  const h = herd();
  const lot = st().inventory.find(
    (l: any) => l.productId === 'layer-ration' && l.quantity > 0,
  );
  if (lot !== undefined) {
    await call('manage_livestock', {
      action: 'feed',
      herdId: h.id,
      inventoryLotId: lot.id,
      quantityKg: Math.min(lot.quantity, Math.ceil(h.head * 0.11)),
    });
    (session as any).roundsUsed = 0;
  }
  const fillL = Math.max(
    0,
    Math.floor(Math.round(h.head * 0.25 * 100) / 100 - Math.max(0, h.waterReserveL ?? 0) + 1e-9),
  );
  if (fillL > 0) {
    await call('manage_livestock', { action: 'water', herdId: h.id, quantityL: fillL });
    (session as any).roundsUsed = 0;
  }
  const collect = await call('manage_livestock', {
    action: 'collect',
    herdId: h.id,
    product: 'eggs',
  });
  (session as any).roundsUsed = 0;
  const lotEgg = st().inventory.find((l: any) => l.productId === 'eggs' && l.quantity > 0);
  let sell: any = null;
  if (lotEgg !== undefined) {
    sell = await call('sell_product', { product: 'eggs', quantity: lotEgg.quantity });
  }
  return {
    kind,
    orderCode: order.code,
    collectCode: collect.code,
    collectData: collect.data,
    lot:
      lotEgg === undefined
        ? null
        : { quantity: lotEgg.quantity, grade: lotEgg.grade },
    sellCode: sell?.code ?? null,
    sellData: sell?.data ?? null,
  };
};

const confinementLeg = await runLeg('confinement');
const rangeLeg = await runLeg('freerange');
log('LEG_CONFINEMENT', confinementLeg);
log('LEG_RANGE', rangeLeg);
log('LEG_GAP', {
  revenueConfinement: confinementLeg.sellData?.revenueCents ?? 0,
  revenueRange: rangeLeg.sellData?.revenueCents ?? 0,
  ratio:
    confinementLeg.sellData?.revenueCents > 0
      ? Math.round(
          (rangeLeg.sellData.revenueCents / confinementLeg.sellData.revenueCents) * 10000,
        ) / 10000
      : null,
  housingPremiumConfinement: confinementLeg.sellData?.eggHousingPremium,
  housingPremiumRange: rangeLeg.sellData?.eggHousingPremium,
});

// ---- Part C: synthetic shell-quality / grade sale comparison ----
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;
const call = async (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);
const herd = () => st().livestock.find((h: any) => h.speciesId === 'layer');
await call('manage_poultry', { action: 'register', herdId: herd().id });
await call('order_input', { product: 'layer-ration', quantity: 100 });
for (let d = 0; d < 2; d += 1) {
  const h = herd();
  const lot = st().inventory.find(
    (l: any) => l.productId === 'layer-ration' && l.quantity > 0,
  );
  if (lot !== undefined) {
    await call('manage_livestock', {
      action: 'feed',
      herdId: h.id,
      inventoryLotId: lot.id,
      quantityKg: Math.min(lot.quantity, Math.ceil(h.head * 0.11)),
    });
    (session as any).roundsUsed = 0;
  }
  const fillC = Math.max(
    0,
    Math.floor(
      Math.round(h.head * 0.25 * 100) / 100 - Math.max(0, h.waterReserveL ?? 0) + 1e-9,
    ),
  );
  if (fillC > 0) {
    await call('manage_livestock', { action: 'water', herdId: h.id, quantityL: fillC });
    (session as any).roundsUsed = 0;
  }
  await advanceDay(session as any);
}
const hC = herd();
const lotC = st().inventory.find(
  (l: any) => l.productId === 'layer-ration' && l.quantity > 0,
);
if (lotC !== undefined) {
  await call('manage_livestock', {
    action: 'feed',
    herdId: hC.id,
    inventoryLotId: lotC.id,
    quantityKg: Math.min(lotC.quantity, Math.ceil(hC.head * 0.11)),
  });
  (session as any).roundsUsed = 0;
}
const fillC = Math.max(
  0,
  Math.floor(
    Math.round(hC.head * 0.25 * 100) / 100 - Math.max(0, hC.waterReserveL ?? 0) + 1e-9,
  ),
);
if (fillC > 0) {
  await call('manage_livestock', { action: 'water', herdId: hC.id, quantityL: fillC });
  (session as any).roundsUsed = 0;
}
const collectC = await call('manage_livestock', {
  action: 'collect',
  herdId: hC.id,
  product: 'eggs',
});
(session as any).roundsUsed = 0;
log('SYNTH_COLLECT', { code: collectC.code, data: collectC.data });
const baseState = structuredClone(st());
const baseLot = baseState.inventory.find(
  (l: any) => l.productId === 'eggs' && l.quantity > 0,
);
log('SYNTH_BASELOT', {
  id: baseLot?.id,
  quantity: baseLot?.quantity,
  grade: baseLot?.grade,
});

const sellWith = async (shellPct: number | null, lotGrade: string | null) => {
  const next = structuredClone(baseState);
  const h = next.livestock.find((x: any) => x.speciesId === 'layer');
  if (shellPct !== null && h?.poultryCycle?.batches?.[0] !== undefined) {
    h.poultryCycle.batches[0].shellQualityPct = shellPct;
  }
  const lot = next.inventory.find((l: any) => l.productId === 'eggs' && l.quantity > 0);
  if (lot !== undefined && lotGrade !== null) lot.grade = lotGrade;
  const shellMultiplier = eggShellQualityMultiplier(next, next.inventory);
  (session as any).idempotency = new Map();
  session.run = { ...session.run, state: next };
  const sell = await call('sell_product', { product: 'eggs', quantity: lot.quantity });
  (session as any).roundsUsed = 0;
  return {
    shellPct: shellPct ?? 100,
    lotGrade: lotGrade ?? 'A',
    preComputedShellMultiplier: shellMultiplier,
    code: sell.code,
    priceCentsPerUnit: sell.data?.priceCentsPerUnit,
    revenueCents: sell.data?.revenueCents,
    quantitySold: sell.data?.quantitySold,
    eggShellQualityMultiplier: sell.data?.eggShellQualityMultiplier,
    productQualityMultiplier: sell.data?.productQualityMultiplier,
  };
};

const intact = await sellWith(100, 'A');
const midShell = await sellWith(85, 'A');
const brokenShellB = await sellWith(70, 'B');
const gradeC = await sellWith(60, 'C');
log('SHELL_GRADE_SALES', { intact, midShell, brokenShellB, gradeC });
log('SHELL_GAP_VS_INTACT', {
  midShellRatio:
    Math.round((midShell.revenueCents / intact.revenueCents) * 10000) / 10000,
  brokenBRatio:
    Math.round((brokenShellB.revenueCents / intact.revenueCents) * 10000) / 10000,
  gradeCRatio:
    Math.round((gradeC.revenueCents / intact.revenueCents) * 10000) / 10000,
});
