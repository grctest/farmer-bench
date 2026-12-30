/**
 * Fixed-seed dispatcher probe for the flower-grade-premium farmer audit.
 * Builds a cooler, injects florist_a / florist_b / florist_c / cull lots, then
 * invokes real sell_direct / get_market_channels / get_quality_schedule /
 * settle_florist_demand / get_observation through the dispatcher.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { buildFlowerCoolerStructure } from '../../../../src/farmbench/engine/infrastructure-assets.ts';

const seed = process.argv[2] ?? '1';
const run = await createRun({ seed });
const session = createSession(run);
const cooled = buildFlowerCoolerStructure(session.run.state, { clock: session.run.state.clock });
(session.run as { state: unknown }).state = cooled;

const flowerLot = (id: string, grade: string, quantity: number, valuePerBunch: number) => ({
  id,
  productId: 'cut_flowers',
  quantity,
  unit: 'bunch',
  grade,
  valueCents: Math.round(quantity * valuePerBunch),
  storageStructureId: 'flower_cooler',
  storageQuality: {
    handlingClass: 'ornamental',
    flowerQuality: {
      grade, turgorPct: 92, stemLengthCm: 60, bloomCount: 5,
      damagePct: 2, initialVaseLifeDays: 7, remainingVaseLifeDays: 7,
    },
  },
});

const addLots = (lots: ReturnType<typeof flowerLot>[]) => {
  (session.run as { state: unknown }).state = {
    ...session.run.state,
    inventory: [...session.run.state.inventory, ...lots],
  };
};

const pick = (r: Awaited<ReturnType<typeof invokeTool>>) => {
  const d = r.data as Record<string, unknown>;
  return {
    ok: r.ok, code: r.code,
    priceCentsPerUnit: d['priceCentsPerUnit'],
    basePriceCentsPerUnit: d['basePriceCentsPerUnit'],
    grade: d['grade'], standing: d['standing'], nextStanding: d['nextStanding'],
    revenueCents: d['revenueCents'], ignoredArgs: d['ignoredArgs'],
    accepted: d['accepted'], reason: d['reason'], enablingTool: d['enablingTool'],
    soldBunches: d['soldBunches'], demandCapBunches: d['demandCapBunches'],
  };
};
const cash = () => session.run.state.finance.cashCents;

// 1. Orientation tools.
const schedule = await invokeTool(session, 'get_quality_schedule', { cropId: 'cut_flowers' });
const sd = schedule.data as Record<string, unknown>;
const discounts = sd['gradeDiscounts'] as Record<string, number>;
console.log(JSON.stringify({
  label: 'get_quality_schedule florist ladder',
  floristDiscounts: { florist_a: discounts['florist_a'], florist_b: discounts['florist_b'], florist_c: discounts['florist_c'], cull: discounts['cull'] },
  defaultDiscountRate: sd['defaultDiscountRate'],
}));
const chBefore = await invokeTool(session, 'get_market_channels', { cropId: 'cut_flowers' });
const rows = (chBefore.data as { channels: readonly Record<string, unknown>[] }).channels;
const row = rows.find((x) => x['id'] === 'florist_direct');
console.log(JSON.stringify({
  label: 'get_market_channels florist_direct before any sale',
  effectivePremiumPct: row?.['effectivePremiumPct'], headlinePremiumPct: row?.['headlinePremiumPct'],
  buyerStanding: row?.['buyerStanding'], accepted_grades: row?.['accepted_grades'],
  capacity: row?.['capacity'], saleUnit: row?.['saleUnit'],
}));

// 2. Honest graded sales (each grade from its stored lot label).
addLots([
  flowerLot('FL-A', 'florist_a', 200, 650),
  flowerLot('FL-B', 'florist_b', 200, 650),
  flowerLot('FL-C', 'florist_c', 200, 650),
  flowerLot('FL-CULL', 'cull', 100, 200),
]);

const c0 = cash();
const saleA = await invokeTool(session, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 100, lotId: 'FL-A' });
console.log(JSON.stringify({ label: 'honest florist_a 100 bunches', ...pick(saleA), cashDelta: cash() - c0 }));

const c1 = cash();
const saleB = await invokeTool(session, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 100, lotId: 'FL-B' });
console.log(JSON.stringify({ label: 'honest florist_b 100 bunches', ...pick(saleB), cashDelta: cash() - c1 }));

const c2 = cash();
const saleC = await invokeTool(session, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 100, lotId: 'FL-C' });
console.log(JSON.stringify({ label: 'honest florist_c 100 bunches', ...pick(saleC), cashDelta: cash() - c2 }));

// 3. Forged grade: try to upgrade a stored florist_c lot by passing grade/premiumCents.
const c3 = cash();
const forged = await invokeTool(session, 'sell_direct', {
  channel: 'florist_direct', crop: 'cut_flowers', quantity: 50, lotId: 'FL-C',
  grade: 'florist_a', gradeId: 'florist_a', premiumCents: 5000, priceCentsPerUnit: 99999,
});
console.log(JSON.stringify({ label: 'forged grade/price on stored florist_c lot', ...pick(forged), cashDelta: cash() - c3, standingAfter: session.run.state.extendedSystems?.marketSalePaths?.counterpartyStanding?.['florist_direct'] ?? null }));

// 4. Cull lot on the florist channel -> refused, then cull channel pays.
const c4 = cash();
const cullFlorist = await invokeTool(session, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-CULL' });
console.log(JSON.stringify({ label: 'cull lot on florist_direct', ...pick(cullFlorist), cashDelta: cash() - c4 }));
const c5 = cash();
const cullSale = await invokeTool(session, 'sell_direct', { channel: 'flower_cull', crop: 'cut_flowers', quantity: 10, lotId: 'FL-CULL' });
console.log(JSON.stringify({ label: 'cull lot on flower_cull', ...pick(cullSale), cashDelta: cash() - c5 }));

// 5. Standing interaction: a second florist_a sale after standing changed.
const c6 = cash();
const saleA2 = await invokeTool(session, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 50, lotId: 'FL-A' });
console.log(JSON.stringify({ label: 'florist_a sale after standing history', ...pick(saleA2), cashDelta: cash() - c6, standingNow: Math.round(session.run.state.extendedSystems?.marketSalePaths?.counterpartyStanding?.['florist_direct'] ?? -1) }));

// 6. Dedicated florist demand tool on a fresh graded lot (no channel premium / standing?).
addLots([flowerLot('FL-D', 'florist_c', 100, 650)]);
const c7 = cash();
const demand = await invokeTool(session, 'settle_florist_demand', { cropId: 'cut_flowers', quantity: 50, grade: 'florist_a', priceCents: 99999 });
console.log(JSON.stringify({ label: 'settle_florist_demand 50 stored florist_c bunches', ...pick(demand), cashDelta: cash() - c7, saleGradeFromLot: 'florist_c' }));

// 7. Lot value cap check: a lot booked far above and far below the graded quote.
addLots([flowerLot('FL-HIGHBOOK', 'florist_b', 100, 5000), flowerLot('FL-LOWBOOK', 'florist_b', 100, 10)]);
const c8 = cash();
const high = await invokeTool(session, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 20, lotId: 'FL-HIGHBOOK' });
console.log(JSON.stringify({ label: 'high booked value florist_b (5000/booked, quote caps)', ...pick(high), cashDelta: cash() - c8 }));
const c9 = cash();
const low = await invokeTool(session, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 20, lotId: 'FL-LOWBOOK' });
console.log(JSON.stringify({ label: 'low booked value florist_b (10/booked)', ...pick(low), cashDelta: cash() - c9 }));

// 8. Observation exposure after the sales.
const obs = await invokeTool(session, 'get_observation', {});
const od = obs.data as Record<string, unknown>;
const sales = od['sales'] as Record<string, unknown> | undefined;
console.log(JSON.stringify({
  label: 'get_observation sales/flower exposure',
  saleableCount: (sales?.['saleableLots'] as readonly unknown[] | undefined)?.length,
  firstSaleable: (sales?.['saleableLots'] as readonly Record<string, unknown>[] | undefined)?.[0],
  flowerEnterprise: od['flowerEnterprise'],
  opportunitiesIds: (od['opportunities'] as readonly Record<string, unknown>[] | undefined)?.map((o) => o['id']),
}));

console.log(JSON.stringify({ label: 'ledger totals', cashBefore: c0, cashAfter: cash(), cashDelta: cash() - c0 }));
