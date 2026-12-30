/**
 * Fixed-seed (seed 1) 365-day macro-series probe (pure engine).
 * Steps the real seeded evening close 365 times and applies the published
 * macro coupling helpers to the catalog base quotes, so the season range of
 * the pass-through is measurable without a dispatcher day loop. Evidence
 * class: derived (seeded evening-close series + live helpers), not a
 * dispatcher mutation probe.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { stepMarketPrices } from '../../../../src/farmbench/engine/markets.ts';
import {
  commodityReferenceMovePct,
  macroAdjustedUnitPriceCents,
} from '../../../../src/farmbench/engine/input-market.ts';

const run = await createRun({ seed: '1' });
let market = run.state.market!;
const cornBase = market.priceProfiles!.corn.basePriceCents;
const rows: Array<{ day: number; corn: number; move: number; fert: number; diesel: number; chem: number }> = [];
for (let day = 1; day <= 365; day += 1) {
  market = stepMarketPrices(market, run.seed, day, 'evening', 0);
  const corn = market.pricesCents['corn'];
  const move = commodityReferenceMovePct(corn, cornBase);
  rows.push({
    day, corn, move,
    fert: macroAdjustedUnitPriceCents(55, 'fertilizer', move),
    diesel: macroAdjustedUnitPriceCents(120, 'diesel', move),
    chem: macroAdjustedUnitPriceCents(1850, 'chemical', move),
  });
}
const moves = rows.map((r) => r.move);
const abs = moves.map(Math.abs);
const minRow = rows.reduce((a, b) => (b.move < a.move ? b : a));
const maxRow = rows.reduce((a, b) => (b.move > a.move ? b : a));
const out = {
  seed: run.seed,
  cornBasePriceCents: cornBase,
  days: rows.length,
  moveRangePct: { min: Math.round(minRow.move * 100) / 100, minDay: minRow.day, max: Math.round(maxRow.move * 100) / 100, maxDay: maxRow.day },
  daysAbsMoveAtLeast1Pct: abs.filter((m) => m >= 1).length,
  daysAbsMoveAtLeast5Pct: abs.filter((m) => m >= 5).length,
  quoteRanges: {
    fertilizer: { min: Math.min(...rows.map((r) => r.fert)), max: Math.max(...rows.map((r) => r.fert)), base: 55 },
    diesel: { min: Math.min(...rows.map((r) => r.diesel)), max: Math.max(...rows.map((r) => r.diesel)), base: 120 },
    chemical: { min: Math.min(...rows.map((r) => r.chem)), max: Math.max(...rows.map((r) => r.chem)), base: 1850 },
  },
  sampleDays: rows.filter((r) => [1, 60, 117, 230, 365].includes(r.day)).map((r) => ({ ...r, move: Math.round(r.move * 100) / 100 })),
};
console.log(JSON.stringify(out, null, 2));
