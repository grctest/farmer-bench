# Stage 6 — Yield effect and uniformity

Verdict: **Partially functional** [source-verified]. Water state does reach yield through the live ET-deficit/soil-water path and VRI; the sensor advice is wired where claimed. The field-level frost-harvest wrapper remains dead (FW-05).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `schedule_irrigation`, `inspect_pivot`, `set_variable_irrigation`, `order_imagery`/`apply_imagery_prescription`, `get_field_status`. |
| Reachable | Pass | `sensorIrrigationAdvice` requires a field; VRI requires known zones; imagery requires a zoned field. |
| Executed | Pass | `schedule_irrigation` calls `sensorIrrigationAdvice` then `assertIrrigationOrderGates`; VRI factor consumed in `applyIrrigateCompletion`. |
| Effective | Pass | Clogged pivot lowers effective mm → soil water → `waterStress`/ET deficit → yield; `frostGuardSurvivalFactor` lifts the crop-kill gate. |
| Observable/recoverable | Partial | `PIVOT_UNIFORMITY` notice and field status disclose uniformity; `frostHarvestGateForField` fallback uncallable (FW-05). |
| Settled/durable | Pass | `withIrrigationSettlement` writes per-zone soil water; settlement helpers are single authorities. |
| Repeatable/economical | Pass (static) | Deterministic seeded readings; advisory helpers labelled `settlementInput: false`. |

## Complete trace — water → yield

- `applyIrrigateCompletion` effective mm includes `pivotUniformityFactor` and `setback.efficacyFactor` (`water-rights.ts:1888-1904`), writes `field.soil.waterMm` (`:1992`) and zone soil water (`:1977-1987`).
- `soil.ts#waterStress(soil)` reads persisted soil water; `spatial-nutrients-spray-health.ts:476` and `automation.ts:599` consume it; `observability.ts:912` publishes it on `get_field_status`.
- Live yield water stress is `yield.ts#WATER_STRESS_KY` / `#etDeficitYieldFactor` (`crops.md:58`); `yield.ts#waterStressFactor` (`:96`, alias `waterStress` at `:184`) is **advisory only** — repo grep finds no production caller, only exports, `validity/authority-map.ts:137`, `timing-curves.ts#ADVISORY_LOSS_FACTOR_LABELS` and `observe-alerts.ts:1627` advisory labels. `timing-curves.ts#lodgingLossFactor` is likewise advisory; live lodging is `yield.ts#lodgingStressFactor` (per `crops.md:58,100`). Scope guardrail **confirmed from source**.
- Frost protection reaches yield: `water-operations.ts#advanceWaterOpsNight:524-538` stamps `field.frostGuardOrdinal`/`frostGuardSurvivalFactor`; `agronomy.ts:1864-1877` passes `guardedLastNight` and the factor into `crop-kill-gates.ts#evaluateCropKillGates`, which uses `frostGuardSurvivalFactor` at `:189-205` and adds `FROST_GUARD_BUFFER_C` (3 °C) at `agronomy.ts:1876`.
- Frost-at-planting reaches yield: `frostPlantingGate` → `plantingFrostAssessment` (`tools/registry-work-order-planting.ts:170-205`) → `frostStandFailed` (`:1577-1588`) → `crop-completion.ts:946-954` multiplies seed quality by `1 - failedStandRisk`.

## Complete trace — uniformity and sensing

- **Public tools/actions & schema**: `inspect_pivot` (`field-work.ts:505-...`, keys `fieldId`, `uniformityPct`, `service`); `schedule_irrigation` (`crop-animal-expansion.ts:294`, keys `fieldId`, `mm`); `set_variable_irrigation` (`:253`, keys `rates`, `fieldId`); `apply_imagery_prescription` (`imagery.ts:308` → `setVariableIrrigation`).
- **Handler**: `inspect_pivot` calls `walkPivotInspection(metered)` (`field-work.ts:540`); `schedule_irrigation` calls `sensorIrrigationAdvice(field, state.sensors, clock, seed)` (`crop-animal-expansion.ts:312-317`) and only books a pass when `advice.advisedMm > 0`.
- **Engine mutation**: `servicePivot` (`water-operations.ts`) raises `field.pivotUniformityPct` by `PIVOT_SERVICE_GAIN = 8` for `PIVOT_SERVICE_COST_CENTS = 6,000`; `setVariableIrrigation` (`variable-irrigation.ts:136`) persists bounded per-zone multipliers rejecting duplicates/out-of-range.
- **Persisted state/invariants**: `field.pivotUniformityPct`, `field.managementZones`, `field.zones[].soilWaterMm`, `field.frostGuardOrdinal`, `field.frostGuardSurvivalFactor`.
- **Observation/alert**: `PIVOT_UNIFORMITY` notice reports `underWateredShare` (`water-rights.ts:1995-2012`); `manage_water_ops status` publishes pivots, frost guards and remaining arming capacity (`tools/registry/water-operations.ts:358-405`); sensor advice is labelled advisory, hidden moisture never published (`sensor-irrigation.ts#sensorIrrigationAdvice`).
- **Ledger/NAV settlement**: pivot service posts 6,000¢; a completed irrigation posts one energy debit (stage 11); advisory reads post nothing.
- **Exact symbols**: `water-rights.ts#pivotUniformityFactor`, `#walkPivotInspection`, `#irrigationStageWeight`, `#resolveIrrigationAuthority`; `variable-irrigation.ts#setVariableIrrigation`, `#variableIrrigationFactor`; `sensor-irrigation.ts#sensorIrrigationAdvice`; `water-operations.ts#frostHarvestGateForField`, `#servicePivot`; `weather.ts#frostHarvestGate`, `#assertFrostHarvestGateParity`.
- **Evidence class**: source-verified.

## Notes

- **FW-05 (Medium)**: `water-operations.ts#frostHarvestGateForField` (`:810-842`) has no live caller. The underlying `weather.ts#frostHarvestGate` **is** live for annual stands at `tools/registry-work-order-harvest.ts:533,874`, `tools/registry-work-orders.ts:1087` and `tools/registry/info-advice.ts:140`; only the documented perennial-block fallback is dead. Fix/regressions in `findings-and-fixes.md`.
- `schedule_irrigation` declares `mm` in its fallback schema but uses `advice.advisedMm` (Low note).
