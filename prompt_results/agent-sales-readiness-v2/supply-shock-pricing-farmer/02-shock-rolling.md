# Stage 2 — Shock rolling

**Question:** does `rollSupplyShocks` draw seeded shocks from the catalog on a
live caller?

## What the source shows

- `src/farmbench/engine/supply-shocks.ts#rollSupplyShocks` filters the catalog
  definitions by
  `uniform(seed, 'supply.shocks', absoluteDay(yearIndex, day), 'annual-<id>', 0) < annual_probability * frequencyMultiplier`.
- `#advanceSupplyShocks` is the live caller, invoked once per year (guarded by
  `supplyShocks.lastUpdateYearIndex !== clock.yearIndex`) with `day: 1`, the
  catalog definitions, the run seed and `runConfig.shockFrequencyMultiplier`.
- `src/farmbench/engine/systems.ts#catalogSystemOptions` always creates the
  `supplyShocks` tick system from `catalog.supplyShocks.shocks` (the
  `shocksEnabled = true` literal), and `createStandardSystems` appends it to the
  standard set; `tick.ts#assertSameSystemSet` pins the set.
- `src/farmbench/tools/registry/market-rhythm.ts` also exposes
  `manage_markets` reads of active shocks through the input-market status.

## Verdict

**Works.** Seeded, catalog-driven, live, once per year. No gap.

## Evidence

Source-verified: `engine/supply-shocks.ts#rollSupplyShocks`,
`#advanceSupplyShocks`; `engine/systems.ts#catalogSystemOptions`.
