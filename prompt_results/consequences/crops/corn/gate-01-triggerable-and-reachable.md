# Gate 1 — Triggerable and reachable (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon (730 for year-boundary). No runtime probe was authorized.

**Gate verdict: PASS (source-verified).** Every corn failure class in the prompt scope is
reachable through a registered public tool, a work order the scheduler dispatches, or a
Night system that runs without agent input. Helpers with no caller were not counted.

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | `plant_field` (field_work order 11), `harvest_field` (18–19), `spray_field`/`fertilise_field` (15–16.5), `irrigate_field`, `activate_work_order`/`pause_work_order`/`resume_work_order`/`cancel_work_order`, `store_grain`, `manage_storage` (`prep_bin`, `dry`, `dry_batch`, `aerate`, `bait`, `move`, `enter_bin`, `assign_bin_observer`), `scout_field`, `get_field_status`, `get_replant_advice`, `get_storage_status`, `sell_spot`, `settle_elevator`, `haul_load`, `schedule_delivery`, `sign_marketing_contract`, `price_hta`, `manage_work_windows`, `donate`. Schemas are generated from handler reads (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`). |
| Registration and availability predicate | `TOOL_REGISTRY` assembled from per-domain entries; `availableToolsForState` filters by phase and domain. Field work is available in `M/A/E` (night has zero agent rounds, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`). Corn needs no enterprise domain beyond `farm`. Harvest requires a mature stand, trafficable field and a capable machine/operator (`src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`, line 233). |
| Handler | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (line 661); `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `src/farmbench/tools/registry/storage.ts` storage actions. |
| Engine mutation | Planting: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (line 784) creates the `CropStand`. Harvest: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (line 589). Storage: shrink/grade/wet-clock writers in `src/farmbench/engine/market-system.ts` (Night) and `src/farmbench/tools/registry/storage.ts`. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` dispatches work orders; `createMarketSystem` runs wet-holding, shrink, heating, co-storage stamps; `createAgronomySystem` runs stand growth and kill gates; `advanceInfrastructureNight` (from `automation.ts#runNightAutomations`) runs storage pests. |
| Persisted state | `field.cropStand` (stage, `gddAccrued`, `cumulativeQuality`, `qualityHistory`, `shatterPct`, `infectionPressure`, `replantRecommended`), field soil (`weedSeedbank`, compaction, nutrients), `fieldHistory`, inventory lots (moisture, grade, `wetHoldingHours`, `pestContaminated`), work orders, ledger, notices. |
| Observation/alert | `get_field_status`, `get_observation`, `get_storage_status`, `get_work_orders`, `get_notices`, planting-window deadlines, standing-shatter alert, silo-heating and wet-holding-limit notices. |
| Recovery action | `plant_field` with `replant: true` (stand failed or `replantRecommended`), label-compliant `spray_field`, `manage_storage` `dry`/`dry_batch`/`aerate`/`prep_bin`/`bait`, `haul_load`, `donate`/paid disposal. |
| Buyer/disposal gate | `src/farmbench/engine/drying.ts#effectiveGradeForLot` at every grain outlet; `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`; `#disposeRefusedLot` for zero-value disposal; lien guard. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`; harvest lot value through `src/farmbench/engine/harvest.ts#harvestToInventory`. |
| Exact source symbol | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`. |
| Evidence class | source-verified (catalog windows from committed-artifact). |

## Failure-class reachability

| Failure class | Public trigger | Reachable? |
|---|---|---|
| Frost after late planting | `plant_field` after the optimum (even after the catalog window; `outsideCatalogWindowWarning` is non-blocking), then a seeded frost night at V6/VT/R1 | Yes — kill gate `evaluateCropKillGates` is on the agronomy tick; `plantingFrostStandFails` prices the booking-time override |
| Snow / cold wet seedbed | Plant into cold saturated soil; `soilTemperatureGate` reduces germination and `crustingEmergenceLossFraction` applies after heavy rain | Yes |
| Drought / water at tassel | `irrigate_field` omitted through VT–R1 | Yes — ET deficit enters `etWaterQualityFactor` in the daily quality product |
| Heat at flowering | Seeded heat spike on a late stand | Yes — `FLOWERING_HEAT_RULES.corn` |
| Waterlogging | Saturate a compacted field; `isTrafficable` gate and denitrification | Yes |
| Nutrient neglect | Skip/mistime `fertilise_field` | Yes — uptake and N stress in agronomy |
| Insect/disease neglect | Skip `scout_field`/`spray_field`; `gray_leaf_spot`, `corn_rootworm`, `waterhemp` profiles | Yes |
| Harvest timing | `harvest_field` early/wet, or never | Yes — harvest is agent-driven; a mature stand persists |
| Storage/moisture/mycotoxin | `store_grain` a wet lot, skip aeration/drying | Yes — wet clock stamped at bin entry above 15% |
| Volunteer/seedbank/soil legacy | Leave weeds and residue, plant corn again | Yes — `weedSeedbank` and continuous-corn factor |

No failure class in the prompt scope depends on a helper without a live caller.
