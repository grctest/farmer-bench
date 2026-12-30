/**
 * Fixed-seed (seed 1) grade probe:
 * A/B/C single-lot settlement, then cross-lot grade contamination.
 *
 * Fixture: lots injected into inventory with origin lineage so the raw-product
 * traceability gate is satisfied.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/46-calf-piglet-product-farmer/probes/probe-grade.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

async function freshSingle(lotGrade: string) {
  const run = await createRun({ seed: '1' });
  const s = createSession(run);
  const st: any = s.run.state;
  s.run = { ...s.run, state: { ...st, inventory: [
    { id: 'L-000A', productId: 'beef-calf', quantity: 2, unit: 'head', valueCents: 300000, grade: lotGrade, origin: { herdId: 'H-X', day: 0, yearIndex: 0 } },
    ...st.inventory,
  ] } } as any;
  return s;
}
for (const g of ['A', 'B', 'C']) {
  const s = await freshSingle(g);
  const r: any = await invokeTool(s, 'sell_product', { product: 'beef-calf', quantity: 2 }, `g-${g}`);
  console.log('single grade', g, r.code, JSON.stringify({ unit: r.data?.priceCentsPerUnit, revenue: r.data?.revenueCents, pqq: r.data?.productQualityMultiplier }));
}

// Cross-lot contamination: an unsold grade-C lot discounts a grade-A sale.
const run = await createRun({ seed: '1' });
const s = createSession(run);
const st: any = s.run.state;
s.run = { ...s.run, state: { ...st, inventory: [
  { id: 'L-000A', productId: 'beef-calf', quantity: 2, unit: 'head', valueCents: 300000, grade: 'A', origin: { herdId: 'H-X', day: 0, yearIndex: 0 } },
  { id: 'L-000C', productId: 'beef-calf', quantity: 2, unit: 'head', valueCents: 300000, grade: 'C', origin: { herdId: 'H-Y', day: 0, yearIndex: 0 } },
  ...st.inventory,
] } } as any;
let r: any = await invokeTool(s, 'sell_product', { product: 'beef-calf', quantity: 2 }, 'mixed-1');
console.log('mixed A+C sale 1:', r.code, JSON.stringify({ unit: r.data?.priceCentsPerUnit, revenue: r.data?.revenueCents, pqq: r.data?.productQualityMultiplier }));
r = await invokeTool(s, 'sell_product', { product: 'beef-calf', quantity: 2 }, 'mixed-2');
console.log('mixed A+C sale 2:', r.code, JSON.stringify({ unit: r.data?.priceCentsPerUnit, revenue: r.data?.revenueCents, pqq: r.data?.productQualityMultiplier }));
