# Findings and fixes — Irrigation and water-rights farmer

Severity-ranked current-source findings. All paths/symbols were resolved in the current tree at audit time. Fixes and regression scenarios are **proposed only**; none was executed. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) | Concurrent plan |
|---|---|---|---|---|---|---|---|---|
| F27-01 | High | 4 Precision water; 6 Settlement; 7 Profit | `settleVariableIrrigation` computes each zone `zoneMm = appliedMm * zoneAcres / totalAcres` and `effectiveMm = zoneMm * factor`. For two equal neutral-factor zones this yields half the ordered depth, while `applyIrrigateCompletion` charges rights (`volumeMl`) and pumping energy from the full `appliedMm`. Adding management zones therefore silently under-waters the crop relative to the paid amount, and the acreage-weighted result is not the mean factor. | src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation; src/farmbench/engine/water-rights.ts#applyIrrigateCompletion; src/farmbench/engine/yield.ts#etDeficitYieldFactor | Apply the full ordered depth to every zone (`zoneMm = appliedMm`) and use factors only to scale effective mm; keep water/energy charges on `appliedMm` and assert the acreage-weighted effective depth equals `appliedMm * weightedFactor * deliveryFactor`. | Order 10 mm on a two-zone field with neutral factors and assert each zone receives 10 mm effective depth and ET/yield reflection. | Order 10 mm on a zoned versus unzoned field and assert identical effective depth when all factors are 1.0. | None mapped |

## Historical / remediated leads (not current findings)

- V27-01 is remediated: `buy_water_right` fallback schema includes `allowCapacityRegression` and `allow_capacity_regression`, and the handler rejects a regressive well when the caller explicitly sets it false.
- V27-02 is remediated: `get_water_status` read path merges `fieldWaterBudgetView` per field.
- V27-03 is remediated: `toolArgSchema("rates")` now resolves a typed entry from `TYPED_TOOL_ARGS`.
