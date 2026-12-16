# Gate 1 - Triggerable and reachable

Prompt `06-sheep` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/schema**: `buy_livestock` (`sheep`), `manage_livestock` (feed, water, graze/move, shear,
  drench, treat, sell, inspect), `perform_species_chore` (`hoof_check`, `parasite_check`),
  `graze_paddock`/`move_herd`, `apply_manure`/mineral tools, `manage_predation`,
  `manage_herd_work`, `sell_product`.
- **Availability**: herd/domain gated by `src/farmbench/tools/registry.ts#availableToolsForState`.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`,
  `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`.
- **Engine**: `src/farmbench/engine/grazing.ts#grazePaddock`, `#checkRotation`;
  `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`;
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
- **Night caller**: `advanceHerdForTick`, `advancePaddocksNight`, `advancePredationNight`,
  `advanceSpeciesChoresNight`.
- **Persisted**: HerdState (parasite score, minerals/dose stamps, wool shear year, health,
  treatments), paddock rest/forage, wool lots.
- **Observation**: `careStatus`, `speciesChoreAlerts`, `predationRiskView`, sale-gate codes.
- **Recovery**: graze/rest, hoof/parasite checks, sheep-mineral, vet, cull, shear.
- **Buyer gate**: `livestockSaleGate`, `sheepCarcassGradeForHerd`, wool grade.
- **Ledger/NAV**: `postLedgerEntry`, `computeNav`.

Result: **PASS**.
