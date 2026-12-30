/** Derived check: difficulty run config vs the multiplier supply shocks use. */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { resolveRunConfig, shockFrequencyMultiplierFor } from '../../../../src/farmbench/engine/run-config.ts';
const catalog = await loadCatalogBundle();
const rows = ['standard','hard','stress'].map((difficulty) => {
  const cfg = resolveRunConfig(catalog, { difficulty: difficulty as any });
  return { difficulty, stored: cfg.shockFrequencyMultiplier ?? null, derived: shockFrequencyMultiplierFor(cfg), supplyShockMultiplierInUse: cfg.shockFrequencyMultiplier ?? 1 };
});
console.log(JSON.stringify(rows, null, 2));
