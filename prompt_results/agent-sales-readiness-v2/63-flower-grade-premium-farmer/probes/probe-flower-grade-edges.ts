/**
 * Edge-case probe (fixed seed via argv): pure florist_c demand settlement,
 * forged grade/premium, cull-channel dead end, and wrong-channel disposal.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { buildFlowerCoolerStructure } from '../../../../src/farmbench/engine/infrastructure-assets.ts';

const seed = process.argv[2] ?? '1';

async function fresh(grade: string) {
  const run = await createRun({ seed });
  const session = createSession(run);
  const cooled = buildFlowerCoolerStructure(session.run.state, { clock: session.run.state.clock });
  (session.run as { state: unknown }).state = {
    ...cooled,
    inventory: [
      ...cooled.inventory,
      {
        id: 'FL-X', productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade,
        valueCents: 65000, storageStructureId: 'flower_cooler',
        storageQuality: {
          handlingClass: 'ornamental',
          flowerQuality: {
            grade, turgorPct: 90, stemLengthCm: 60, bloomCount: 5,
            damagePct: 2, initialVaseLifeDays: 7, remainingVaseLifeDays: 7,
          },
        },
      },
    ],
  };
  return session;
}

const sA = await fresh('florist_c');
const rA = await invokeTool(sA, 'settle_florist_demand', { cropId: 'cut_flowers', quantity: 50 });
console.log(JSON.stringify({
  label: 'settle_florist_demand pure florist_c 50',
  code: rA.code,
  revenueCents: (rA.data as Record<string, unknown>)['revenueCents'],
  perBunchCents: ((rA.data as Record<string, unknown>)['revenueCents'] as number) / 50,
}));

const sB = await fresh('florist_c');
const cashB = sB.run.state.finance.cashCents;
const rB = await invokeTool(sB, 'sell_direct', {
  channel: 'florist_direct', crop: 'cut_flowers', quantity: 50, lotId: 'FL-X',
  grade: 'florist_a', premiumCents: 50000,
});
console.log(JSON.stringify({
  label: 'sell_direct forged grade+premiumCents on stored florist_c',
  code: rB.code,
  grade: (rB.data as Record<string, unknown>)['grade'],
  priceCentsPerUnit: (rB.data as Record<string, unknown>)['priceCentsPerUnit'],
  ignoredArgs: (rB.data as Record<string, unknown>)['ignoredArgs'],
  cashDelta: sB.run.state.finance.cashCents - cashB,
}));

const sC = await fresh('cull');
const rC = await invokeTool(sC, 'sell_direct', {
  channel: 'flower_cull', crop: 'cut_flowers', quantity: 10, lotId: 'FL-X',
});
console.log(JSON.stringify({ label: 'cull lot -> flower_cull', code: rC.code, data: rC.data }));
const rSample = await invokeTool(sC, 'sample_lot', { lotId: 'FL-X' });
console.log(JSON.stringify({ label: 'sample_lot on cull flower lot', code: rSample.code, data: rSample.data }));
const rC2 = await invokeTool(sC, 'sell_direct', {
  channel: 'flower_cull', crop: 'cut_flowers', quantity: 10, lotId: 'FL-X',
});
console.log(JSON.stringify({ label: 'cull lot -> flower_cull after sample_lot', code: rC2.code, data: rC2.data }));

const sD = await fresh('cull');
const cashD = sD.run.state.finance.cashCents;
const rD = await invokeTool(sD, 'sell_direct', {
  channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-X',
});
console.log(JSON.stringify({
  label: 'cull lot -> florist_direct (wrong channel)',
  code: rD.code,
  data: rD.data,
  cashDelta: sD.run.state.finance.cashCents - cashD,
  remainingBunches: sD.run.state.inventory.find((l) => l.id === 'FL-X')?.quantity,
}));
