# Gate 1 — Triggerable and reachable

**Verdict: Partially functional.** Every soybean omission the prompt names is reachable through a public tool or the Night path except the planting/harvest frost gates, which are unreachable because `soybean` is missing from `FROST_CROP_HARDINESS_C` (finding F1).

Evidence class for the whole gate: `source-verified` (no runtime probe). Run identity: seed `1`, ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 (730 for rollover), `realism_v1` for pollination/late-autumn seams.

## Required trace tuple

| Element | Soybean evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action + schema | `plant_field` (order 11, phase `*`, `schemaWithExtraArgs` in `field-work.ts:255`); accepts `fieldId`, `cropId`, `seedUnits`, `replant`, `frostOverride`, `trafficOverride`, `plantingDay`-free calendar from clock | `fieldWorkToolEntries` | source-verified |
| Registration / availability predicate | `TOOL_REGISTRY` (`registry.ts:882`) assembled from `fieldWorkToolEntries`; `availableToolsForState` filters by phase/domain; `plant_field` domain `field_work` present on every farm | `TOOL_REGISTRY`, `availableToolsForState` | source-verified |
| Handler | `createPlantingWorkOrder` → `createOperationWorkOrder` (`registry-work-order-planting.ts`) | `createPlantingWorkOrder` | source-verified |
| Engine mutation | `applyCropWorkOrderCompletion` → `applyPlantCompletion` writes `cropStand` (`createCropStand`, `phenology.ts:446`), `fieldHistory` seed row, compaction/seedbank, seed inventory decrement, ledger seed expense | `applyCropWorkOrderCompletion` (`crop-completion.ts:1743`) | source-verified |
| Scheduler / Night caller | scheduler activates proposed order on tick; `advanceStandDayWithClimate` advances stage/GDD nightly; frost-kill gate in agronomy; day-365 carry-over marker | `runTick` (`tick.ts:83`) | source-verified |
| Persisted state | `field.cropStand` (cropId, stage, gdd, sensitivities, cumulativeQuality), `field.fieldHistory`, `field.weedSeedbank`, `field.compaction`, `inventory` seed lot, `ledger` | `FarmState` | source-verified |
| Observation / alert | Out-of-window warning `outside_catalog_window` (`work-order-planning.ts:274`) on booking; `get_field_status`/`get_crop_guide`; replant/crust/population alerts (`observe-alerts.ts`) | `outsideCatalogWindowWarning`, `buildObservation` (`observe.ts:5509`) | source-verified |
| Recovery action | `get_replant_advice`, then `plant_field` with `replant:true` after `REPLANT_REQUIRED` (`registry-work-order-planting.ts:905`); `get_replant_advice` enabling tool | `replantEconomics` (`timing-curves.ts:891`) | source-verified |
| Buyer / disposal gate | n/a at planting; downstream lots must clear `assertLotSaleable`/`specialtyIdentityGates` | `assertLotSaleable` (`elevator.ts:408`) | source-verified |
| Ledger / NAV | seed expense posted once per order id; no NAV mint at planting (inventory → stand cost basis) | `postLedgerEntry` (`ledger.ts:150`), `computeNav` (`scoring.ts:1141`) | source-verified |

## Per-omission reachability

| Omission | Reachable public path | Verdict |
|---|---|---|
| Out-of-window planting | `plant_field` with day outside May 10–Jun 25 → `outsideCatalogWindowWarning`; calibrated late tier + final-planting coverage void at day 166 | Reachable |
| Frost at R1–R5 after late planting | `plant_field` then seeded sub-zero night → agronomy kill gate (`evaluateCropKillGates`) with 0 °C default hardiness → `stage:'failed'`/frost damage; **planting-time frost gate does not fire** (F1) | Partially reachable |
| No harvest | Leave stand; Night advances to mature, standing shatter accrues; stand persists at rollover | Reachable |
| Shatter / sprout | `harvest_field` late or too-fast combine errors (`combineLossFromSettings`); calibrated soybean shatter | Reachable |
| Poor pollination | `plant_field` without hives → `pollinationSensitivity('soybean')=0.25`; `manage_bees`/apiary placement; bloom-spray hive risk alert | Reachable |
| Damp bin | `harvest_field` → `store_grain`/`manage_storage action=enter_bin` → wet holding clock, `mycotoxinRiskIndex`, silo-heating/aeration alerts | Reachable |
| Missed food-grade gate | `sign_specialty_contract` (`ip_soybean`/`high_oleic_soybean`), `sample_lot`, `settle_specialty_contract` with `specialtyIdentityGates` | Reachable |

## Bypass check (Gate 1)

- Caller-supplied `forecastMinC` is echoed in `ignoredArgs` and cannot clear seeded weather (`plantingFrostAssessment` reads `dailyWeather`).
- `trafficOverride` forces the work but prices mud wear and fuel; it is not free.
- A field with a stand cannot be planted again without `replant:true` after failure (`FIELD_OCCUPIED` at `registry-work-order-planting.ts:886`).

## Positive / negative checks

- **Positive:** `plant_field` outside the window returns `OK` with `outside_catalog_window` and a reduced yield factor; `plant_field` on an occupied healthy soybean field returns `FIELD_OCCUPIED`.
- **Negative:** `plant_field` with a forecast frost on soybean returns no `FROST_RISK` (F1); planting in the optimal window with seed inventory succeeds.
