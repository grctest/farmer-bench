# Stage 4 — Weather and climate: good and bad

Celsius GDD, crusting, water/heat/frost/hail and nightly potato late-blight pressure are live; PVY/blackleg have no model at all and the blight protectant "window" is reduced to any completed fungicide spray.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| GDD 7.2/29 °C basis, 1,350 to maturity, no vernalization; °F ×1.8 never ±32 | source-verified + committed-artifact | PASS | `potato.json:4-10`; `catalog/crops.ts#assertCanonicalGddUnits:54-84`; `core/units.ts#fahrenheitDaysToCelsiusDays`; `phenology.ts#gddForDay` |
| `potatoBlightPressure` computed nightly and persisted | source-verified | PASS | `crop-quality.ts#potatoBlightPressure:32-71`; `agronomy.ts:860-889` writes `fieldCropQuality('potato', …)` |
| `predictedFloweringDayFor` published for planning | source-verified | PASS | `phenology.ts#predictedFloweringDayFor`; `observability.ts:303`; `observe.ts:560` |
| Crusting (`CRUSTING_EMERGENCE`, `crustingEmergenceLossFraction`), waterlogging, ET deficit (`WATER_STRESS_KY`), heat/frost/hail | source-verified | PASS | `timing-curves.ts:353-390`; `crop-zones.ts:1287`; `yield.ts#WATER_STRESS_KY#waterStressFactor`; `timing-curves.ts#frostKillFactor#floweringHeatFactor`; `weather.ts#hailDamageForField` |
| Blight/PVY/blackleg spray windows are real label gates | source-verified | PARTIAL/FAIL | `application-constraints.ts:573-587` labels only `fungicide-blight`; zero source hits for PVY/blackleg |
| Protectant window economics tied to humid/leaf-wetness timing | source-verified | FAIL | `crop-completion.ts:1036-1065` treats any completed fungicide as `sprayedProtectant`; `potatoBlightTimingAdjustment:817-835` takes no spray-day input |
| Replant economics available | source-verified | PARTIAL | `timing-curves.ts#replantEconomics:652`; generic use at `registry-work-order-planting.ts:485` (no potato trigger) |

## Full trace

- **Public tool/action + exact schema.** `spray_field` (`field_id`, `product_id`, `rate_l_ac`, optional ticket terms; `field_work`, M/A; `registry.ts:267-271`), `irrigate_field`, `get_forecast`/`get_field_status`. `manage_sprayer` clean/notify in `storage`/`operations` groups.
- **Registration/availability predicate.** Unique registrations; spray work order gate applies `applySprayLabelChecks` (`work-order-label-checks.ts#applySprayLabelChecks`), `changeoverReason` (`sprayer-hygiene.ts`) and blocking reasons `PHI|REI|PLANT_BACK|BUFFER` (`work-order-label-checks.ts#BLOCKING_LABEL_REASONS`), so label compliance is a real gate. No state predicate requires a humidity/leaf-wetness threshold to open a "blight window".
- **Handler.** `createSprayWorkOrder` validates label; completion in `crop-completion.ts` records completed `spray_field` orders. Any completed fungicide product id containing `fungicide` sets `sprayedProtectant = true` (`:1036-1065`).
- **Engine mutation.** Nightly blight pressure → `field.cropQuality.blightPressure`; at harvest `potatoBlightTimingAdjustment` returns a value factor (0.6–1) and grade (sample/US No.2/US No.1) folded into `diseaseFactor`/`diseaseGrade` (`crop-completion.ts:1059-1069`) and then lot value (`:1138-1147`). Crusting/emergence losses carried on stand; water stress via `WATER_STRESS_KY` in yield.
- **Scheduler/Night caller.** `createAgronomySystem:629` nightly pass computes pressure; scheduler runs spray/irrigate orders (`scheduler/index.ts`).
- **Persisted state + invariants.** `field.cropQuality.blightPressure`, `stand.leafWetnessHours`, `infectionPressure`, `crustLossPct`, `hailDamagePct`, `frostDamagePct`; invariants validate crop quality ledger.
- **Observation/alert.** `get_field_status` publishes `blightPressure`, `leafWetnessHours`, `predictedFloweringDay`, Et/stress fields (`observability.ts:298-305,315`); `buildObservation` alerts carry enabling tools (`observe.ts:1669`). PVY/blackleg never appear.
- **Ledger/NAV settlement.** Spray cost posted via agronomy charges; disease factor reduces lot value at harvest and thus NAV inventory.
- **Exact source symbols.** `engine/crop-quality.ts#potatoBlightPressure#potatoBlightQuality#potatoBlightTimingAdjustment`, `engine/agronomy.ts#createAgronomySystem`, `engine/application-constraints.ts#CROP_PROTECTION_LABELS#checkApplicationLabel`, `engine/timing-curves.ts#CRUSTING_EMERGENCE#crustingEmergenceLossFraction#frostKillFactor#floweringHeatFactor`, `engine/yield.ts#WATER_STRESS_KY#waterStressFactor`, `tools/registry/field-work.ts#spray_field`, `tools/work-order-label-checks.ts#applySprayLabelChecks`.
- **Evidence class.** Source-verified; catalog GDD/label committed-artifact; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed PASS (label gate real). Effective PARTIAL (blight pressure live; window untimed; no PVY/blackleg). Observable PASS for blight, FAIL for PVY/blackleg. F-04 (High), F-06 (Medium).

## Stage verdict

**Partially functional.** Weather physics and late-blight pressure are live and consequential; the multi-disease spray-window strategy is not implemented.
