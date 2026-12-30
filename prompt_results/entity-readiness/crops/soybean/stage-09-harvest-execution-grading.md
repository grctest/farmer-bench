# Stage 9 — Harvest execution and quality grading

**Outcome:** fully functional (source-verified).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Combine/header configuration and `COMBINE_SETTING_WINDOWS` | source-verified | `engine/machinery.ts#COMBINE_SETTING_WINDOWS`, `#checkMachineConfigure`, `#headerCoversCrop`; `tools/registry-work-order-activation.ts` | pass |
| Combine settings → rotor loss/cracked grain/dockage; Night application | source-verified | `engine/harvest.ts#combineLossFromSettings`; `engine/machinery.ts#crackedGrainDockPct`; `engine/machinery-system.ts#applyCombineLoss` | pass |
| Header mismatch and rock ingestion | source-verified | `engine/harvest.ts#headerMismatchOutcome`, `#rockIngestionOutcome`; `crop-completion-harvest.ts`; `crop-zone-commit.ts` | pass |
| Harvest settlement pipeline and lot minting | source-verified | `engine/crop-completion-harvest.ts#applyHarvestCompletion`; `engine/harvest.ts#harvestToInventory`; `crop-zone-commit.ts#settleZonedHarvest` | pass |
| Integer bushels, 60 lb/bu test weight, 18% severe gate, grade and dockage persisted | source-verified | `harvestToInventory` rounds; `grainTestWeightBand` (60 lb/bu profile); `settleLot` (`assertLotSaleable`); `harvestReport` on lot | pass |
| Nutrient export and legume credit ledger entry | source-verified | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; `crop-completion-harvest.ts` legume credit; `harvest.ts` `nutrientCreditKgHa` stamp | pass |
| Rejected work rolls back (no lot minted) | source-verified | `tools/registry-work-order-harvest.ts`; `crop-completion-harvest.ts` throws on invalid order; no state write before validation | pass |
| 70 bu/ac ceiling bounds the lot | source-verified | `engine/yield.ts#yieldPotential` × `biologicalYield`; catalog ceiling | pass |
| PHI violation downgrades lot to sample grade | source-verified | `crop-completion-harvest.ts` (`phiViolated` → `grade: 'sample'`) | pass |
| Harvest test weight and grade derived from stand quality | source-verified | `engine/crop-quality.ts#grainTestWeightBand`, `#harvestGradeForCrop`; `crop-completion.ts#harvestTestWeightLbPerBu` | pass |

## End-to-end trace

- **Tools**: `harvest_field` (whole-field or zone scope), `configure_machine`
  (header/combine), `settle_elevator` (post-harvest), `start_work_order`.
- **Reachability**: armed machine + operator/capacity bound by the scheduler;
  missing header or wrong scope causes `HEADER_MISMATCH` / unconfigured
  combine refusals.
- **Handler**: harvest completion validates maturity, header, settings,
  moisture; computes combine and moisture/shatter losses, grade, test weight,
  PHI; calls `settleCropNutrientsAtHarvest` and `harvestToInventory`.
- **Mutation**: lot created with grade, moisture, test weight, dockage, value,
  harvest report; soil pools debited; N credit banked (soybean); field history
  written; stand cleared.
- **Observation**: `get_inventory`, `get_observation`, `manage_harvest
  status` expose the lot and its measurements.
- **Invariants**: `harvest-summary.ts#assertHarvestSummaryState`, inventory
  and history checks run in `assertStateInvariants`.

## Notes

- `applyCombineLoss` in `machinery-system.ts` charges combine wear/downtime,
  while per-lot rotor/cracked-grain loss is applied in harvest completion
  through `combineLossFromSettings` with `hasCombineLossApplied` guarding
  double charging.
- Both zoned and whole-field settlement call the same `grainMoistureBandsForCrop`
  / `grainTestWeightBand` helpers and both downgrade cracked grain above 0.08
  to sample; the zoned path additionally subtracts generic delay spoilage
  (see Stage 8).

