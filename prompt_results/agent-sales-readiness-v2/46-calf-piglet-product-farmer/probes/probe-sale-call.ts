/**
 * Fixed-seed (seed 1) sale-call probe: caller-supplied price is rejected,
 * engine quote is authoritative for beef-calf and piglet.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/46-calf-piglet-product-farmer/probes/probe-sale-call.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const s = createSession(run);
const st: any = s.run.state;
s.run = { ...s.run, state: { ...st, inventory: [
  { id: 'L-000A', productId: 'beef-calf', quantity: 2, unit: 'head', valueCents: 300000, grade: 'A', origin: { herdId: 'H-X', day: 0, yearIndex: 0 } },
  { id: 'L-000P', productId: 'piglet', quantity: 5, unit: 'head', valueCents: 25000, grade: 'A', origin: { herdId: 'H-Y', day: 0, yearIndex: 0 } },
  ...st.inventory,
] } } as any;

let r: any = await invokeTool(s, 'sell_product', { product: 'beef-calf', quantity: 2, priceCentsPerHead: 999999 }, 'price-1');
console.log('caller priceCentsPerHead:', r.code, JSON.stringify(r.data));
r = await invokeTool(s, 'sell_product', { product: 'beef-calf', quantity: 2, price: 1 }, 'price-2');
console.log('caller price:', r.code, JSON.stringify(r.data));
r = await invokeTool(s, 'sell_product', { product: 'beef-calf', quantity: 2 }, 'clean-1');
console.log('clean beef-calf:', r.code, JSON.stringify({ unit: r.data?.priceCentsPerUnit, revenue: r.data?.revenueCents }));
r = await invokeTool(s, 'sell_product', { product: 'piglet', quantity: 5 }, 'clean-2');
console.log('clean piglet:', r.code, JSON.stringify({ unit: r.data?.priceCentsPerUnit, revenue: r.data?.revenueCents }));
