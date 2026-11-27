# Stage 6 — Planting calendar: right, too early, too late (`sorghum`)

Gate result: **Partially functional**. The May 15–Jul 5 window, day-170 final planting, 0.7 void factor, soil-temperature gate, crusting and replant mechanics are live; but the calibrated Plan-29 tier does not cover sorghum, no replant trigger exists for it, and the advertised window's last 16 days are already insurance-void.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| Window May 15–Jul 5, optimum May 25–Jun 20 | `src/farmbench/catalog/data/crops/sorghum.json:11-31` | source-verified | Exposed |
| `PLANTING_SLOPES.sorghum` optimum day 145, early 0.3%/day, late 0.6%/day, min soil 12 °C | `src/farmbench/engine/timing-curves.ts:59-64` | source-verified | Effective |
| `plantingDateYieldFactor` live | `timing-curves.ts:138-153`; called `src/farmbench/engine/crop-completion.ts:497-503`, `src/farmbench/engine/crop-zones.ts:437` | source-verified | Effective |
| `calibratedPlantingCropForCrop('sorghum')` → **null**; calibrated tiers not applied | `timing-curves.ts:305-312`; call `crop-completion.ts:496-499` | source-verified | Effective |
| `soilTemperatureGate` / `germinationFactor` use the 12 °C sorghum gate | `timing-curves.ts:179-191`; `crop-completion.ts:526-529`; `crop-zones.ts:330` | source-verified | Effective |
| Final planting day 170 (Jun 19); `finalPlantingCoverage` → `void_uninsured`; `FINAL_PLANTING_VOID_FACTOR = 0.7` | `timing-curves.ts:721-795`; consumed `crop-completion.ts:507-514` | source-verified | Effective |
| Jul 5 = Jan day 186 > 170 → 0.7 fitness penalty and no coverage (source-derived) | `timing-curves.ts:726,761-791`; arithmetic from calendar | source-verified | Effective |
| Past-deadline warning published at order creation | `src/farmbench/tools/registry-work-order-planting.ts:149-161` | source-verified | Observable |
| Crusting loss & replant telemetry live, but `REPLANT_TRIGGERS` has corn/soybean only → no sorghum population replant trigger | `timing-curves.ts:353-390,397-442`; `src/farmbench/engine/agronomy.ts:920-937,1256-1269` | source-verified | Effective |
| 1,300 GDD from Jul 5 reaches maturity before frost only under warm temperatures — conditional, source-derived (no run) | `phenology.ts:254-294`, `sorghum.json:7`; `agronomy.ts:183-190` (default hardiness 0 °C), `:1151-1165` | source-verified | Effective |

## Full trace

1. **Public tool/action + schema.** `create_work_order`/`plant_field` accepts `cropId`, `fieldId`, `seedRate`/`seedUnit`/`populationFactor`, `varietyId`, `seedLotId`, `finalPlantingOverride`, `zoneId`/`zones[]`; `replant` variant exists for failed stands. `get_field_status` publishes the stand and `replantRecommended`.
2. **Registration/availability.** Single registration; phase/`availableToolsForState` gating; capacity-bound activation.
3. **Handler.** `registry-work-order-planting.ts#createPlantingWorkOrder` validates crop, seed rate vs catalog, seedPlate/variety warnings (`:171-...`), past-final warning (`:149-161`), and binds or queues.
4. **Engine mutation.** `applyCropWorkOrderCompletion` computes `plantingFitness` (`crop-completion.ts:497-503`), `lateInsuranceFactor` (`:507-514`), germination/seedbed/downforce factors, and calls `createCropStand` with `gddTarget` 1300 and `upperTempC` 38 (`:642-643`).
5. **Scheduler/Night caller.** `createSchedulerSystem` (`systems.ts:166`) advances planting orders; agronomy nightly pass advances GDD (`agronomy.ts:1290-1333`); drought stand-kill/replant gating at `:1184-1210`.
6. **Persisted state + invariants.** `cropStand.plantingDay`, `.stage`, `.gddAccrued`, `.replantRecommended`, `field.establishmentBonusPct`; `state.workOrders[]`; invariants at `invariants.ts:89`, `invariants-extra.ts`.
7. **Observation/alert.** `predictedFloweringDay`, `replantRecommended`, `past_final_planting:...:uninsured` warning, `ZONE_FAILED` for failed stands.
8. **Ledger/NAV settlement.** Seed cost and custom planting post at order time; growing-crop NAV uses `growingCropValueCents`; a rejected/paused order does not mint a stand.
9. **Exact symbols.** `timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#calibratedPlantingCropForCrop`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#REPLANT_TRIGGERS`, `crop-completion.ts#applyCropWorkOrderCompletion`, `registry-work-order-planting.ts#createPlantingWorkOrder` — source-verified.

## Gate assessment

- **Exposed/Reachable/Executed:** pass.
- **Effective:** partial — legacy slope, soil gate, crusting and insurance void are live; calibrated tier and sorghum replant trigger are not.
- **Observable/recoverable:** pass — deadline warning and replant telemetry are published.
- **Settled/durable:** pass.
- **Repeatable/economical:** conditional — a Jul 5 planting is insurance-void at 0.7 fitness; reaching maturity before frost is a source-derived possibility, not a verified run.

Stage verdict: **Partially functional** — calendar mechanics work; window/deadline mismatch and missing calibrated/replant coverage are material. Findings F-06, F-07.
