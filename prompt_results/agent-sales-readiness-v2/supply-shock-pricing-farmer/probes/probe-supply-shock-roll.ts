/**
 * Deterministic seeded supply-shock lottery audit.
 * Uses the exact `rollSupplyShocks` caller path (catalog definitions, year 0
 * day 1) and `createSupplyShockRecord` to show magnitude and duration.
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSupplyShockRecord,
  rollSupplyShocks,
} from '../../../../src/farmbench/engine/supply-shocks.ts';

const catalog = await loadCatalogBundle();
const definitions = catalog.supplyShocks?.shocks ?? [];
const out: any = { catalogShocks: definitions.map((d) => ({ id: d.id, category: d.category, annualProbability: d.annual_probability, priceMultiplier: d.price_multiplier, rationingPct: d.rationing_pct, substitutes: d.substitutes })) };
out.seed1Year0 = rollSupplyShocks({ seed: '1', definitions, yearIndex: 0, day: 1 }).map((d) => d.id);
out.seed1Years0to2 = [0, 1, 2].map((yearIndex) => ({
  yearIndex,
  hits: rollSupplyShocks({ seed: '1', definitions, yearIndex, day: 1 }).map((d) => d.id),
}));
out.firstSeedsWithInputShockYear0 = [];
for (let seed = 1; seed <= 60; seed += 1) {
  const hits = rollSupplyShocks({ seed: String(seed), definitions, yearIndex: 0, day: 1 });
  if (hits.some((d) => d.category === 'fuel' || d.category === 'fertilizer')) {
    out.firstSeedsWithInputShockYear0.push({ seed: String(seed), hits: hits.map((d) => d.id) });
  }
}
const fuelDef = definitions.find((d) => d.id === 'shock-fuel-rationing');
const fertDef = definitions.find((d) => d.id === 'shock-fertilizer-spike');
if (fuelDef !== undefined) {
  out.seed10Record = createSupplyShockRecord({ id: 'SS-0-shock-fuel-rationing', definition: fuelDef, clock: { yearIndex: 0, day: 1 }, seed: '10', affectedProductIds: ['diesel'] });
}
if (fertDef !== undefined) {
  out.seed13Record = createSupplyShockRecord({ id: 'SS-0-shock-fertilizer-spike', definition: fertDef, clock: { yearIndex: 0, day: 1 }, seed: '13', affectedProductIds: ['fertilizer-n', 'fertilizer-p2o5', 'fertilizer-k2o'] });
}
console.log(JSON.stringify(out, null, 2));
