/**
 * Fixed-seed (seed 1) health diagnostic for the layer flock.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-health.ts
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
await call('order_input', { product: 'layer-ration', quantity: 200 });
for (let day = 1; day <= 25; day += 1) {
  const h = herd();
  const ration = st().inventory.find(
    (l: any) => l.productId === 'layer-ration' && l.quantity > 0,
  );
  let feedCode = 'SKIP';
  if (ration !== undefined) {
    const feed = await call('manage_livestock', {
      action: 'feed',
      herdId: h.id,
      inventoryLotId: ration.id,
      quantityKg: Math.min(ration.quantity, Math.ceil(h.head * 0.13)),
    });
    feedCode = feed.code;
    (session as any).roundsUsed = 0;
  }
  const fillL = Math.max(
    0,
    Math.floor(
      Math.round(h.head * 0.25 * 100) / 100 - Math.max(0, h.waterReserveL ?? 0) + 1e-9,
    ),
  );
  let waterCode = 'SKIP';
  if (fillL > 0) {
    const water = await call('manage_livestock', {
      action: 'water',
      herdId: h.id,
      quantityL: fillL,
    });
    waterCode = water.code;
    (session as any).roundsUsed = 0;
  }
  if (day % 2 === 0 || day === 1) {
    const h2 = herd();
    log(`H_${day}`, {
      head: h2.head,
      health: Math.round(h2.healthPct * 100) / 100,
      feedReserve: Math.round((h2.feedReserveKg ?? 0) * 100) / 100,
      water: Math.round((h2.waterReserveL ?? 0) * 100) / 100,
      disease: h2.disease ?? null,
      feedCode,
      waterCode,
      withheld: h2.withholdReason ?? null,
    });
  }
  if (day < 25) await advanceDay();
}
