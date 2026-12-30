/**
 * Fixed-seed (seed 10) check of the repository's scripted farm-year driver.
 * Shows whether the shock seed can complete a 365-day reference season.
 */
import { runScriptedFarmYear } from '../../../../src/farmbench/runner/scripted.ts';

const result = await runScriptedFarmYear('10');
console.log(JSON.stringify({
  seed: result.seed,
  completedYears: result.completedYears,
  cropYears: result.cropYears,
  ticks: result.ticks,
  navCents: result.navCents,
  harvestedCropLots: result.harvestedCropLots,
  soldCropLots: result.soldCropLots,
  cropSaleRevenueCents: result.cropSaleRevenueCents,
  feedCostsCents: result.feedCostsCents,
  rentCostsCents: result.rentCostsCents,
  debtCents: result.debtCents,
}, null, 2));
const st = result.finalState as any;
if (st) {
  console.log(JSON.stringify({
    clock: st.clock,
    supplyShocks: st.supplyShocks,
    cash: st.finance?.cashCents,
  }, null, 2));
}
