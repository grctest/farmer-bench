# Stage 2 — Acquisition and planting

**Header:** seed `--seed 1` (recorded, no probe run) · ruleset `standard` · opening scenario default 365-day farm · horizon 365 days / 1,460 ticks · **runtime not re-probed**. Evidence class: **source-verified** unless marked committed-artifact.

## End-to-end trace

| Link | Current source evidence | Evidence class |
|---|---|---|
| Public tool / exact schema | `order_input` — `tools/registry/inputs.ts:158-165` (product id, quantity, optional delivery day). `plant_field` — `tools/registry/field-work.ts:291-294` (domain `field_work`, phase `*`), schema admits `fieldId`/`field_id`, `cropId`/`crop_id`, `seedUnits`/`seed_units`, `variety`, `zoneId`/`zones`, `plantBackElapsedDays`, `targetPopulation` etc. | source-verified |
| Registration / availability | Single registry entry each; provider-visible; no root prerequisite. `plant_field` refuses perennial block (`field-work.ts:309-319`) and enforces herbicide carryover (`:320-362`, `carryoverPlantBackDays/Met` `application-constraints.ts:427-443`). | source-verified |
| Handler | `order_input` resolves `product = catalog.products[productId]`, rejects unknown ids (`inputs.ts:176-178`), delivers next morning. `plant_field` → `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts:661+`): rejects enterprise/fish-pond/pasture land (`:678-714`), unsupported/unpriced crop (`:717-768`), occupied stand without `replant` (`:848-885`), untrafficable field unless `trafficOverride` (`:886-896`), whole-field acres (`:942-949`), whole positive `seedUnits` (`:968-991`), tender cleanout when prior crop differs (`:1292-1309`). | source-verified |
| Catalog IDs / units (committed-artifact) | `seed.json:182` `seed-potato` (unit `lb`, 2,200 lb/ac), `:198` `seed-sugar_beet` (unit `seeds`, 55,000 seeds/ac). Handler builds `seed-${cropId}` (`registry-work-order-planting.ts:471`) and `normalizeUnit()` strips `/ac` (`:474`) so inventory matches catalog. | source-verified / committed-artifact |
| Rotation spacing | `crop-quality.ts#ROTATION_INTERVAL_YEARS:1680-1682` = 3 for potato and sugar beet; `registry-work-order-planting.ts#collectPlantingWarnings:367-384` pushes `rotation_interval_short:<…>` when `yearsSinceHere < 3`; `refinedRotationQualityFactor` applies a 0.96 root-repeat factor. **Priced warning, not a hard refusal.** | source-verified |
| Work-order activation | `createOperationWorkOrder` (`registry-work-order-planting.ts:1591-1597`), `maybeActivateCropWorkOrder(..., {requireRunnable:true})` (`:1661-1663`); queued orders retain seed until bound (`:1664-1681`). Public `activate_work_order` (`tools/registry/scheduler.ts:388-393`, `scheduler`, `M/A/E`) re-derives capacity/implement capability. | source-verified |
| Engine mutation | `crop-completion.ts#applyPlantCompletion` opens the stand (`createCropStand`) with `yieldUnit` from catalog `yield_ceiling` split (`crop-completion.ts:1152-1155`: `cwt` / `t`), stamps seed charge, planting fitness, soil-class multiplier, accumulated planting-fitness product. | source-verified |
| Scheduler / Night | Agronomy Night advances GDD/quality on trafficable, thermally gated fields (`crops.md#Crop development`; `agronomy.ts#createAgronomySystem`). | source-verified |
| Persisted state & invariants | `field.cropStand`, `field.soil`, `field.fieldHistory`, work orders, inventory seed lots. `assertStateInvariants` checks stand quality-ledger and sensitivity sums (`invariants.ts:127-240`). | source-verified |
| Observation / alert | `get_field_status` establishment factors, water budget; `pendingInputs` lists paid-but-undelivered orders with due day (`tools.md#Observations`); `ENABLING_TOOL_REQUIRED` / `NEEDS_INPUT_DELIVERY` refusals. | source-verified |
| Ledger / NAV | Seed purchase debits input/cash via `order_input`; growing-crop NAV `crop-valuation.ts#growingCropValueCents` at scoring (0.85 haircut in `FORCED_LIQUIDATION_HAIRCUTS`). | source-verified |

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | PASS | Both tools single, provider-visible, correct phase/domain. |
| Reachable | PASS | Input delivery must precede planting; field eligibility gates have actionable codes. |
| Executed | PASS | Work-order create + activate bind resources before charge. |
| Effective | PASS | Stand opened with catalog-derived `cwt`/`t` yield unit; rotation priced as warning. |
| Observable | PASS | Field status/pending inputs/establishment alerts. |
| Settled | PASS | Seed cash and growing-crop NAV follow one authority. |

## Related findings

F24-20 (3-year interval not disclosed in `get_crop_guide`; advisory-only by design).
