# 02 — Shock rolling (prompt §3.2)

Question: does `rollSupplyShocks` draw seeded shocks from the catalog on a
live caller? **Evidence: source-verified.**

- Symbol: `engine/supply-shocks.ts:216#rollSupplyShocks` — per-definition
  `uniform(seed,'supply.shocks',absoluteDay(year,day),'annual-'+id) <
  annual_probability * frequencyMultiplier`.
- Live caller chain: `catalogSystemOptions` (`engine/systems.ts:100-103`,
  `shocksEnabled=true` whenever `catalog.supplyShocks` present) →
  `createSupplyShockSystem` (`supply-shocks.ts:330`, TickSystem
  `supplyShocks`) → `createStandardSystems` (`systems.ts:198-200`) →
  `advanceSupplyShocks` (`supply-shocks.ts:273` calls `rollSupplyShocks`).
  A second dormant path exists: `engine/market-system.ts:315` calls
  `advanceSupplyShocks` only if `createMarketSystem` receives
  `options.supplyShocks`; the standard assembly (`systems.ts:196`) passes no
  options, so in standard runs only the tick system rolls.
- Catalog: `catalog/supply-shocks.ts:13#loadSupplyShockCatalog` →
  `catalog/data/supply-shocks/shocks.json` (6 entries: fuel .05, fertilizer
  .08, parts .10, grid .04, bridge .03, broadband .04; sum ≈ 0.34/yr) →
  `catalog/loader.ts:457#assertSupplyShockReferences` validates
  `affected_product_categories` against product categories at bundle load.
- Gating quirk (source-verified): `advanceSupplyShocks:268` rolls **once per
  year** — only when `lastUpdateYearIndex !== clock.yearIndex`, with the draw
  addressed at day 1. A shock therefore always "starts" on the first tick of
  a crop year; there is no mid-year onset. `frequencyMultiplier` falls back to
  `state.runConfig.shockFrequencyMultiplier` (`:271`).

**Works.** Seeded, deterministic, catalog-driven, on the standard tick for
every catalog run. The runner preview and engine tick share
`advanceSupplyShocks`, so opening economics match (lat `events-markets`).

**Gaps.** (a) Annual-only onset + ≈0.34 expected shocks/yr means most
365-day years (including any given seed) show no shock at all — the persona's
edge is unreachable in a typical year (F-05-6, Info/economic calibration).
(b) The dormant `market-system.ts:315` path is a second caller that would
double-advance if ever wired with options; the `lastUpdateYearIndex` guard
makes it idempotent, but the duplication is a maintenance hazard (F-05-5 Low).
