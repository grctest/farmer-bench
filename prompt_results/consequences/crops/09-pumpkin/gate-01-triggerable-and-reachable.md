# Gate 1 - Triggerable and reachable

Verdict: **Functional.** Late/early planting, frost, skipped hand-pick, warm/chilled holding and buyer refusal are all reachable from public tools; profile strings alone are not counted.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` / `create_planting_work_order`; `harvest_field` (hand-pick via `HAND_HARVEST_LABOUR`); `manage_storage` (produce holding readings); `sell_spot`; `sell_direct`; `settle_specialty_contract`; `sign_specialty_contract` |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`; crop tools `M/A/E`; no pumpkin-specific tool hidden |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts` produce holding; `markets-specialty.ts` |
| Engine mutation | `CropStand`, lot (unit `lb`, grade, `storageQuality.holdingTempC/holdingRhPct/chillingPct/storageLossPct`), ledger, work order crew/hours |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler` (hand-harvest crew); `agronomy`/`market-system` Night holding decay |
| Persisted state | `fields[].cropStand`, `inventory[]`, `storageQuality`, `ledger.postings`, `workOrders[]` |
| Observation/alert | planting-window deadlines; crust; frost/heat quality; wet-limit; silo/produce holding notices |
| Recovery action | replant, re-hand-pick, re-cool, sort, feed/compost diversion, disposal |
| Buyer/disposal gate | `settledLotPriceCents` (contract-strict for pumpkin), `specialtyIdentityGates` |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav` |
| Source symbols | `pumpkin.json`; `timing-curves.ts#PLANTING_SLOPES.pumpkin` (optimalDay 142, 0.003/0.006, minSoilTempC 12), `#REPLANT_TRIGGERS.pumpkin` (2,678 vs 4,463, deadline 155), `#FINAL_PLANTING_DAYS.pumpkin` 160; `bees.ts#CROP_POLLINATION.pumpkin` `[1, strong]`; `crop-quality.ts#pumpkinFrostInjuryPct`, `#produceHoldingLoss`, `#PUMPKIN_CHILLING_INJURY_MAX_C`; `scheduler/capacity.ts#HAND_HARVEST_LABOUR.pumpkin` |
| Evidence class | source-verified; committed-artifact for catalog values |

## Reachability

| Omission | Reachable | Evidence |
|---|---|---|
| Plant before May 10 / after Jun 10 | Yes; non-blocking window warning; past final date (Jan DOY 160) is `void_uninsured` 0.7 | source-verified |
| Frost before harvest | Yes; frost nights in the 14-day harvest lookback price `pumpkinFrostInjuryPct`; stand kill gate is separate | source-verified |
| Omit hand-pick | Yes; harvest is a hand-labour order requiring 3 crew x 8 h/ac | source-verified |
| Skip pollination contract / spray bloom beside hives | Yes; sensitivity 1, required 1 hive/ac; bloom-spray hazard alert | source-verified |
| Warm/wet holding | Yes; `manage_storage` records temperature/RH; Night `produceHoldingLoss` | source-verified |
| Sub-10 C chilling | Yes; `PUMPKIN_CHILLING_INJURY_MAX_C` 10 | source-verified |
| Buyer rejection | Yes; produce grades `immature`/`chilled`/`rotted` are in `GRADE_DISCOUNTS`; contract-strict refusal | source-verified |
