# Gate 3 - Progressive and bounded

Prompt `04-layer-hens-and-eggs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: stale/wet litter, skipped collection, feed/water shortfall, heat.
- **Engine mutation**: litter decay clamps at 0
  (`src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`); floor-egg loss is a
  clamped union (`FLOOR_EGG_MAX_BROKEN_PCT` 60, `FLOOR_EGG_MAX_CONTAMINATION_PCT` 50,
  `collectableEggUnits` floors); mortality uses the shared `dailyMortality` clamps;
  `layerLayMultiplier` is bounded by light, shell and age factors.
- **Persisted**: litter, floor-egg age/contamination, health, product units.
- **Observation**: degradation notices name `collect_eggs`.
- **Recovery**: chores, collection, thinning.
- **Ledger/NAV**: lost dozens; chore cost.

Result: **PASS**.
