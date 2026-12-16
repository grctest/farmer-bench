# Gate 1 - Triggerable and reachable

Prompt `10-fish-pond` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/schema**: `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond` (care/ration,
  aerate, treat, repair), `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`
  (`src/farmbench/tools/registry/crop-animal-expansion.ts`).
- **Availability**: pond tools are registered in the livestock/markets domains and gated by
  state/domain (`src/farmbench/tools/registry.ts#availableToolsForState`).
- **Handler**: `src/farmbench/tools/registry/crop-animal-expansion.ts` dispatchers calling
  `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`,
  `#careForFishPond`, `#aerateFishPond`, `#treatFishPond`, `#repairFishPond`,
  `#harvestFishPond`, `#sellFish`.
- **Engine**: `#advanceAquacultureNight`, `#pondOxygenPct`, `#pondDiseasePressure`,
  `#fishGrade`, `#fishPondStatus`.
- **Night caller**: `advanceAquacultureNight` on the Night phase.
- **Persisted**: `FishPondState` on `extendedSystems.aquaculture`, structures, inventory fish lots.
- **Observation**: `get_fish_pond_status`; notices `POND_WATER_SHORTAGE`, `POND_OXYGEN_ALERT`,
  `POND_DISEASE_ALERT`, `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE`,
  `POND_HARVEST_READY`.
- **Recovery**: care, ration, aeration, treatment, repair, water wait, rebuild.
- **Buyer/disposal gate**: `sell_fish` (lien guard, lot consumption), harvest work order.
- **Ledger/NAV**: `postLedgerEntry`, `computeNav`, `pondStructureConditionCents`.

Result: **PASS**.
