/**
 * Seed-1 baseline: the deterministic 365-day scripted farm year through the
 * public dispatcher, with no paid information purchases.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/information-roi-farmer/probes/probe-02-baseline-season.seed1.ts
 */
import { runScriptedFarmYears } from '../../../../../src/farmbench/runner/scripted.ts';

const seed = '1';
const t0 = Date.now();
const result = await runScriptedFarmYears(seed, 1, 'dispatcher');
const finalState = (result as any).finalState;
const out = {
  seed,
  elapsedMs: Date.now() - t0,
  completedYears: result.completedYears,
  cropYears: result.cropYears,
  ticks: result.ticks,
  navCents: result.navCents,
  terminal: result.score.terminal,
  harvestedCropLots: result.harvestedCropLots,
  harvestedCropQuantity: result.harvestedCropQuantity,
  soldCropLots: result.soldCropLots,
  rejectedCropLots: result.rejectedCropLots,
  cropSaleRevenueCents: result.cropSaleRevenueCents,
  debtCents: result.debtCents,
  cashCents: finalState?.finance?.cashCents ?? null,
  finalClock: finalState?.clock ?? null,
  finalField: finalState?.fields?.[0]
    ? {
        id: finalState.fields[0].id,
        cropStage: finalState.fields[0].cropStand?.stage ?? null,
        cropId: finalState.fields[0].cropStand?.cropId ?? null,
        varietyId: finalState.fields[0].cropStand?.varietyId ?? null,
      }
    : null,
  inventoryCropLots: (finalState?.inventory ?? [])
    .filter((lot: any) => lot.harvestReport !== undefined)
    .map((lot: any) => ({
      id: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      unit: lot.unit,
      varietyId: lot.varietyId ?? null,
      grade: lot.grade ?? null,
    })),
  infoNetworkPresent: finalState?.extendedSystems?.infoNetwork !== undefined,
  sensorsInState: finalState?.sensors?.length ?? 0,
};
console.log(JSON.stringify(out, null, 2));
