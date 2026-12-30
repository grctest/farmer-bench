/**
 * Fixed-seed (seed 1) catalog/mapping probe.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/46-calf-piglet-product-farmer/probes/probe-catalog.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  isMappedLivestockProduct,
  speciesForLivestockProduct,
  speciesIdsForLivestockProduct,
} from '../../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

for (const p of ['beef-calf', 'piglet', 'pork', 'cull-cow', 'honey_extracted', 'hatchery-chick', 'semen-straw', 'manure', 'weaned_piglet', 'weaned_lamb']) {
  console.log('mapped', p, isMappedLivestockProduct(p), 'species', JSON.stringify(speciesForLivestockProduct(p)));
}
console.log('piglet speciesIds:', JSON.stringify(speciesIdsForLivestockProduct('piglet')));
console.log('beef-calf speciesIds:', JSON.stringify(speciesIdsForLivestockProduct('beef-calf')));

const run = await createRun({ seed: '1' });
const s = createSession(run);
const st: any = s.run.state;
s.run = { ...s.run, state: { ...st, inventory: [
  { id: 'L-000Z', productId: 'hatchery-chick', quantity: 5, unit: 'chick', valueCents: 1750 },
  ...st.inventory,
] } } as any;
const r: any = await invokeTool(s, 'sell_product', { product: 'hatchery-chick', quantity: 5 }, 'cat-1');
console.log('sell hatchery-chick:', r.code, JSON.stringify(r.data));
const r2: any = await invokeTool(s, 'sell_product', { product: 'weaned_piglet', quantity: 1 }, 'cat-2');
console.log('sell weaned_piglet:', r2.code, JSON.stringify(r2.data));
