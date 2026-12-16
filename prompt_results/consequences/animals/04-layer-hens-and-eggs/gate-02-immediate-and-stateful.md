# Gate 2 - Immediate and stateful

Prompt `04-layer-hens-and-eggs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/action**: skip feed/water; skip litter/brooder chores; skip collection.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` sets reserve
  shares and condition/health; `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`
  decays litter `2`/night and docks `2` health below `40%`, and costs `1` health for a brooder
  outside `24-35 C`; `src/farmbench/engine/poultry.ts#floorEggDegradationFor` ages uncollected
  units.
- **Persisted**: litterConditionPct, healthPct, productUnits, floorEggAgeDays, hatching seams.
- **Observation**: `speciesChoreAlerts` (`SPECIES_CHORE_MISSED`), `FLOOR_EGG_DEGRADED`,
  reserve alerts.
- **Recovery**: paid chores and collection.
- **Ledger/NAV**: chore labour cost; lost egg units.

Result: **PASS**.
