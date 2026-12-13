# Gate 1 - Triggerable and reachable

Verdict: **Functional.** Every canola omission in the prompt is reachable through a
public tool or Night path; no canola-specific tool is hidden.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` / `create_planting_work_order`; `harvest_field`; `spray_field`; `manage_bees`; `manage_storage` (`store_grain`, `aerate`, `dry_batch`); `sell_spot`; `sell_direct`; `settle_specialty_contract`; `haul_load`/`schedule_delivery`/`settle_elevator` (bushel lots); `deliver_to_coop` |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`; crop tools `M/A/E`; no canola-specific gate |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts`; `markets-tool-sell-spot.ts`; `markets-specialty.ts` |
| Engine mutation | `CropStand` (stage/GDD/quality/crustLossPct), lot (unit `bu`, moisture, grade, storageQuality), ledger |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler`; `market-system.ts#createMarketSystem`; `agronomy.ts#createAgronomySystem` |
| Persisted state | `fields[].cropStand`, `inventory[]`, `ledger.postings`, `fieldHistory` |
| Observation/alert | `crop:canola_crust:` (deadline + `plant_field`), `crop:crust:`, `crop:shatter:`, head-rot is not applicable to canola, planting-window deadlines, wet-limit and silo-heating notices |
| Recovery action | replant (`replantTriggered` / `replantEconomics`), spray, netting, aeration, drying (`dry_batch` supports bushel lots), disposal |
| Buyer/disposal gate | `settledLotPriceCents`; `specialtyIdentityGates`; canola feed diversion (`canola_oil` + `diversion:'feed'`) |
| Ledger/NAV settlement | `postLedgerEntry`; `postSpecialtySettlement`; `computeNav` |
| Source symbols | `catalog/data/crops/canola.json`; `timing-curves.ts#PLANTING_SLOPES.canola` (optimalDay 98, 0.003/0.006, minSoilTempC 5), `#REPLANT_TRIGGERS.canola` (270,000 vs 393,250, deadline 115), `#FINAL_PLANTING_DAYS.canola` 140; `bees.ts#CROP_POLLINATION.canola` `[0.5, fs25_boosted]`; `crop-quality.ts#canolaShatterPct`; `pests.ts#PEST_PROFILES` (no canola sclerotinia) |
| Evidence class | source-verified; committed-artifact for catalog values |

## Omission reachability

| Omission | Reachable | Evidence |
|---|---|---|
| Plant before Mar 15 / after Apr 15 | Yes; window warning is non-blocking, past final date (Jan DOY 140) is `void_uninsured` at 0.7 fitness | source-verified |
| Cold/cloddy seedbed then crusting | Yes; `crustingEmergenceLossFraction` (25 mm/48 h on loam/clay_loam, 20-35%) persisted as `crustLossPct`; alert at >=10% and a canola-specific cold-seedbed alert | source-verified |
| Frost on tiny seedlings | Yes; canola hardiness -5 C in `hardinessThresholdC` and `FROST_CROP_HARDINESS_C` | source-verified |
| Drought/heat at flowering | Yes; Ky `{overall 0.95, flowering 1.2}`, heat rule 30 C/1 day | source-verified |
| No hives | Yes; sensitivity 0.5, required 0.5 hives/ac | source-verified |
| Skip a labelled spray | Yes; `spray_field` and pest pressure | source-verified |
| Pod shatter / no harvest by Aug 15 | Yes; `canolaShatterPct` + generic `shatterLossFactor`; stand persists | source-verified |
| Damp small-seed bin | Yes; `store_grain` accepts bu oilseed; wet clock and oilseed heating gate | source-verified |
| Dry a damp canola lot | Yes; `dry_batch` accepts bushel lots, 35 C ceiling only for dry bean, 60 C generic | source-verified |
| Elevator haul | Yes; `haul_load` accepts bushel lots | source-verified |
| Co-op delivery | Yes; `deliver_to_coop` accepts bushel lots | source-verified |
