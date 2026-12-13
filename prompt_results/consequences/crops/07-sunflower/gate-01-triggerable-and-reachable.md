# Gate 1 - Triggerable and reachable

Verdict: **Partially functional.** Every agronomic omission is reachable through a
public tool or Night path; the pound-lot elevator haul path is not coherently
reachable (refused by `haul_load`, mis-booked by `sell_spot`).

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` / `create_planting_work_order` (`tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/registry-work-order-planting.ts#createPlantingWorkOrder`); `harvest_field` (`tools/registry-work-order-harvest.ts#createHarvestWorkOrder`); `spray_field`; `manage_bees` (`tools/livestock/apiary.ts#apiaryToolEntries`); `manage_storage` (`tools/registry/storage.ts`, actions `store_grain`, `aerate`, `dry_batch`); `sell_spot` (`tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`); `sell_direct`; `settle_specialty_contract` (`tools/registry/markets-specialty.ts:811`); `haul_load` / `schedule_delivery` (`tools/registry/logistics.ts#logisticsToolEntries`); `install_wildlife_control` |
| Registration and availability predicate | `TOOL_REGISTRY` sorted by fractional order; `availableToolsForState` filters by phase and domain prerequisites. Crop tools are phase `M/A/E`; no sunflower-specific tool is gated out. |
| Handler | Planting: `crop-completion.ts#applyPlantCompletion` via scheduler completion. Harvest: `crop-completion-harvest.ts#applyHarvestCompletion`. Storage: `storage.ts` `store_grain` / `aerate` / `dry_batch`. Sale: `markets-tool-sell-spot.ts`, `markets-specialty.ts`. |
| Engine mutation | Persisted `CropStand` (stage/GDD/quality/birdDamagePct), `FieldState.cropQuality`, inventory lot (unit `lb`), `storageQuality`, wet-holding clock, ledger postings. |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler` completes crop orders; `market-system.ts#createMarketSystem` runs Night shrink/heating; `agronomy.ts#createAgronomySystem` advances the stand. |
| Persisted state | `FarmState.fields[].cropStand`, `FarmState.inventory[]`, `FarmState.ledger.postings`, `FarmState.scheduled[]`, `FarmState.workOrders[]`. |
| Observation/alert | `observe-alerts.ts` head-rot alert (`crop:head_rot:`), bird-exposure alert (`crop:bird_damage:`), infection alert (`crop:infection:`), wet-holding limit notice, silo-heating notice, planting-window deadlines (`work-order-planning.ts#plantingWindowDeadlines`). |
| Recovery action | Replant flag on a plant order (`replantTriggered`, `replantEconomics`); `spray_field`; `install_wildlife_control` netting; `manage_storage aerate`; `manage_storage dry_batch` (refuses pound lots - see F5); disposal. |
| Buyer/disposal gate | `market-sale-paths.ts#settledLotPriceCents`, `#cropQualityRefusal`; `specialty-contracts.ts#specialtyIdentityGates`; `market-sale-paths.ts#bushelOnlyLotBlock` (flower-only block); elevator path requires a delivered lot. |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`, `#scoreFarmRun`; `crop-valuation.ts#growingCropValueCents`. |
| Source symbols | `catalog/data/crops/sunflower.json`; `timing-curves.ts#PLANTING_SLOPES` (sunflower optimalDay 140, 0.002/0.005, minSoilTempC 8); `#FINAL_PLANTING_DAYS` (sunflower 165); `bees.ts#CROP_POLLINATION` (sunflower `[0.5, fs25_boosted]`); `pests.ts#PEST_PROFILES.dry_bean_sclerotinia`; `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`; `wildlife.ts#birdDamagePctForExposure`. |
| Evidence class | source-verified (paths), committed-artifact (catalog values). |

## Per-omission reachability

| Omission | Reachable? | Evidence |
|---|---|---|
| Plant outside May 1-Jun 15 / past final date Jun 14 (Jan DOY 165) | Yes. `work-order-planning.ts#outsideCatalogWindowWarning` is non-blocking; `finalPlantingCoverage` returns `void_uninsured` past the date and `applyPlantCompletion` applies `FINAL_PLANTING_VOID_FACTOR` 0.7. | source-verified |
| Frost at flowering/seed fill after late planting | Yes. Weather-driven frost reaches `crop-kill-gates.ts#evaluateCropKillGates`; sunflower hardiness defaults to 0 C in `hardinessThresholdC`. | source-verified |
| Drought at seed fill | Yes. `agronomy.ts` ET path uses `yield.ts#WATER_STRESS_KY`; sunflower `{overall 0.85, flowering 1.15}`. | source-verified |
| Heat at flowering | Yes. `FLOWERING_HEAT_RULES.sunflower` threshold 36 C, 1 hot day, stage `flowering`; applied in `evaluateCropKillGates` and thermal quality. | source-verified |
| No hives | Yes. `bees.ts#pollinationFactor` returns `1 - 0.15*sensitivity` at zero coverage (0.925 for sunflower). Live callers: harvest `canonicalPollinationFactor` and flowering tick. | source-verified |
| Missed Sclerotinia protectant | Yes. Wet stand raises `stand.infectionPressure`; harvest branch reads `CROP_SPRAY_WINDOWS.dry_bean` window for sunflower. | source-verified |
| Bird exposure past maturity | Yes. `birdDamagePctForExposure` accrues 0.8%/day capped at 30%; netting reduces. Alert at >=5%. | source-verified |
| Never harvest | Yes. The stand persists; no year-rollover clear was found; the harvest order remains possible in a later year. | source-verified |
| Damp bin self-heating | Yes. `store_grain` accepts pound oilseed through the bushel-equivalent; wet clock and `siloHeatingRisk` (oilseed gate 15%/15 C/12 h) run at Night. | source-verified |
| On-farm drying of a damp pound lot | **No.** `storage.ts#dryBatch` refuses `lot.unit !== 'bu'` with `NON_GRAIN_LOT`; only `aerate` accepts pound lots. | source-verified |
| Elevator haul of a pound lot through `haul_load` | **No.** `logistics.ts` haul handler returns `VALIDATION_ERROR` when `lot.unit !== 'bu'`. | source-verified |
| `sell_spot` with `scheduleHaul:true` on a pound lot | Yes, and it books pounds as bushels (`scheduleHaulBooking`) - see F1. | source-verified |
| Co-op delivery (`deliver_to_coop`) despite `coop_contract` listing sunflower | **No.** The handler refuses `lot.unit !== 'bu'`. | source-verified |

## Counter-evidence

`lat.md` states weight-unit lots must use spot/direct channels because
`haul_load` refuses non-`bu` lots (`marketing-channels`), so the haul refusal is
intentional unit-aware routing. The finding is that `sell_spot`'s scheduling
branch bypasses that rule and that the delivery requirement then has no legal
path.
