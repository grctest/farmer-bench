/**
 * Fixed-seed (seed 1) probe: does the observation-advertised
 * `perform_species_chore collect_eggs` path mint a saleable egg lot?
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-chore.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;
const call = async (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);
const advanceDay = async () => {
  for (let i = 0; i < 4; i += 1) {
    session.run = endPhase(session.run, session.systems, session.expectedSystems, {
      validate: false,
    });
  }
  (session as any).roundsUsed = 0;
  (session as any).failureCounts = new Map();
  (session as any).lockedCalls = new Set();
  (session as any).idempotency = new Map();
};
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
  const fillL = Math.max(
    0,
    Math.floor(
      Math.round(h.head * 0.25 * 100) / 100 - Math.max(0, h.waterReserveL ?? 0) + 1e-9,
    ),
  );
  if (fillL > 0) {
    await call('manage_livestock', { action: 'water', herdId: h.id, quantityL: fillL });
    (session as any).roundsUsed = 0;
  }
  await advanceDay();
}
const h1 = herd();
log('BEFORE_CHORE', {
  productUnits: h1.productUnits,
  eggLots: st().inventory.filter((l: any) => l.productId === 'eggs').length,
});
const chore = await call('perform_species_chore', {
  herdId: h1.id,
  choreId: 'collect_eggs',
});
(session as any).roundsUsed = 0;
log('CHORE_RESULT', { code: chore.code, data: chore.data });
log('AFTER_CHORE', {
  productUnits: herd().productUnits,
  eggLots: st()
    .inventory.filter((l: any) => l.productId === 'eggs')
    .map((l: any) => ({ id: l.id, quantity: l.quantity, grade: l.grade })),
});
const egg = st().inventory.find((l: any) => l.productId === 'eggs' && l.quantity > 0);
if (egg !== undefined) {
  const sale = await call('sell_product', { product: 'eggs', quantity: egg.quantity });
  (session as any).roundsUsed = 0;
  log('CHORE_SALE', { code: sale.code, data: sale.data });
}
