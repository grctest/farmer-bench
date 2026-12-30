# Gate 1 — Triggerable and reachable

Verdict: **Partially functional** (technical support: partially; economic result: partially).

Public planting, harvest, storage and sale paths can reach late/early planting, cold-seedbed booking, frost injury, hand-harvest omission (via the default zoned path), warm/chilled holding, and buyer refusal/price haircuts. Several prompted triggers are **not reachable** through any public action: rough hand-handling bruise, the Oct 1–20 harvest-window failure, a pumpkin outlet grade refusal, and holding-expiry alerting.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (phase `*`, order 11; `zoneId`/`zones`, `soilTempC` from state, `finalPlantingOverride`), `harvest_field` (phase `*`, order 18; `frostOverride`, `zoneId`/`zones`), `hold_produce` (phase `M/A/E`, order 26.6; `lotId`, `temperatureC`, `relativeHumidityPct`), `sell_direct` (order 78, `M/A/E`), `sell_spot` (order 22, `E`), `process_harvest_lot` (order 142, `M/A/E`), `sign_specialty_contract` (order 31.5), `file_specialty_document` (order 31.6), `spray_field` (order 15, `M/A/E`), `manage_harvest` (crew booking). |
| Registration / availability predicate | All are in `[[src/farmbench/tools/registry.ts#TOOL_REGISTRY]]`; `availableToolsForState` filters by phase and enterprise. None is hidden for a pumpkin-only farm. |
| Handler | `createPlantingWorkOrder` / `createZonedPlantingWorkOrder` (`registry-work-order-planting.ts`), `createHarvestWorkOrder` / `createZonedHarvestWorkOrder` (`registry-work-order-harvest.ts`), `hold_produce` and `store_root_crop` handlers (`registry/storage.ts`), `specialtyMarketToolEntries` (`registry/markets-specialty.ts`), `sell_direct` (`registry/market-channels.ts`), `process_harvest_lot` (`registry/crop-animal-expansion.ts`). |
| Engine mutation | `plantZone` (`engine/crop-zones.ts#plantZone`), `applyPlantCompletion` (`engine/crop-completion.ts`), `harvestQualityOverlay` (`engine/crop-quality.ts#harvestQualityOverlay`), `advanceStoredCropQuality` (`engine/crop-quality.ts#advanceStoredCropQuality`), `settledLotPriceCents` (`engine/market-sale-paths.ts#settledLotPriceCents`). |
| Scheduler / Night caller | Night runs `createAgronomySystem` (`engine/agronomy.ts`) → `advanceStoredCropQuality`; `runTick` applies the day/phase clock. No automatic planting/harvest scheduling exists. |
| Persisted state | `field.cropStand` / zone `cropStand` (`gddAccrued`, `stage`, `plantingFitness`, `plantingYear`, `qualityHistory`), `field.fieldHistory`, `inventory[].storageQuality`, `inventory[].grade`, `inventory[].bruisePct`, `inventory[].valueCents`, `market.contracts`, `extendedSystems.signedSpecialtyContracts`. |
| Observation / alert | `get_field_status`, `get_storage_status`, `get_observation` alerts: `crop:pumpkin_frost`, `crop:bloom_drift`, `crop:handling_risk`, `crop:water_stress`, pollination plan. Dead: no Oct 1–20 harvest-window failure and no holding-expiry alert. |
| Recovery action | Replant (`plant_field` after `terminate_crop`), frost-override harvest, re-cool (`hold_produce`), sort (`process_harvest_lot`), dispose (`dispose_expired_finished_good` / refused-lot disposal). |
| Buyer / disposal gate | `lotGradeHoldQuarantineBlock` (unsound grades and persisted `refusalReason`), `contractSaleMode` (pumpkin → `no_contract` without a signed buyer), `postharvestProduceGrade`. No pumpkin outlet refusal matrix (contrast `potatoOutletGradeDecision`). |
| Ledger / NAV settlement | `postLedgerEntry` via sale/specialty settlement; NAV through `computeNav` (inventory value + cash). No runtime probe. |
| Source symbols and evidence class | `catalog/data/crops/pumpkin.json` (committed-artifact); `catalog/crops.ts#SPECIALTY_CROP_IDS`; `engine/timing-curves.ts#PLANTING_SLOPES.pumpkin` (optimalDay 142, loss 0.003 early / 0.006 late, 12 °C gate); `engine/crop-completion.ts#applyPlantCompletion`; `engine/crop-quality.ts#pumpkinFrostInjuryPct`; `engine/crop-quality.ts#produceHoldingProfileForCrop`; `engine/market-sale-paths.ts#contractSaleMode` (source-verified). |

## Required attempts

| Failure class | Reachable? | Finding |
|---|---|---|
| Wrong planting window (before May 10 / after Jun 10) | Yes — `plant_field` accepts the booking with `outside_catalog_window` warning, pricing date fitness and `past_final_planting` insurance void. Cold soil warns and only refuses at `COLD_SEEDBED_ZERO_YIELD`. | `PLANTING_SLOPES.pumpkin`; `finalPlantingCoverage` |
| Frost before harvest | Yes — `pumpkinFrostInjuryPct` and `pumpkinFrostGradeCeiling` run in `harvestQualityOverlay` from 14 days of seeded sub −1 °C nights. | F-15 (mislabelled generic alert) |
| Pollination failure | Yes — missing hives and bloom spray reduce `harvestPollination`. | F-08 (quantity/value not grade) |
| Unharvested field | Yes — `writeCarryOverFieldMarker` only on whole-field tick; zoned path misses it. | F-12 |
| Bruise / rot | Partially — harvest stamp `bruisePct` (2/8/10%) and warm/wet holding reach grade/value; rough `handHarvestHandling='rough'` has no caller. | F-05 |
| Chilling injury | Yes — `hold_produce` below 10 °C sets `chillingPct` at Night. | — |
| Hand-pick omission | Yes in principle, but the crew gate is skipped on the default zoned path. | F-04 |
| Harvest window | No — `harvestWindowBlock` only enforces dry bean/sugar beet. | F-06 |

## Verdict

Triggerable and reachable for late planting, frost, cool-holding, and contract refusal; not reachable for rough hand-handling, the harvest-window failure, and a pumpkin outlet grade refusal. **Partially functional.**
