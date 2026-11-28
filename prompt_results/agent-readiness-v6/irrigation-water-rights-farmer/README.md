# Irrigation and water-rights farmer — agent readiness v6

Current-source re-audit (batch 064). One overall verdict: **Partially functional**.

Water-right acquisition, well capacity/drought math, irrigation work-order completion, VRI/fertigation, frost/winter operations and yield/energy settlement are wired in current source; prior schema and budget-view findings are remediated. One source-verified arithmetic defect remains: `settleVariableIrrigation` apportions the applied depth across zones, so a zoned field receives roughly 1/n of the ordered millimetres while right usage and pumping energy are charged on the full depth. No runtime success is claimed.

## Technical support

**Partially functional.** All water tools resolve once; `buy_water_right` admits `allowCapacityRegression` in its fallback schema; `fieldWaterBudgetView` is published through observability; `advanceWaterOpsNight` resolves frost arms at Night and `applyIrrigateCompletion` enforces rights/capacity/burst gates.

## Economic result

**Not verifiable, with a water-depth/charge mismatch.** Pumping energy and annual-right usage are computed from `appliedMm`, but zoned settlement divides that depth by zone acreage share before applying VRI factors, under-watering the crop relative to what was paid for (F27-01). No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).

## Scope

Constrained water timing, rights, precision application, frost protection and winterisation only; land acquisition, livestock water beyond stock checks and market trading out of scope.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact**, **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 1, Medium 0, Low 0. Findings fixed since the prior audit: 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Rights | [stage-2-rights.md](stage-2-rights.md) | Fully functional |
| 3 Scheduling | [stage-3-scheduling.md](stage-3-scheduling.md) | Fully functional |
| 4 Precision water | [stage-4-precision-water.md](stage-4-precision-water.md) | Partially functional |
| 5 Frost and winter | [stage-5-frost-winter.md](stage-5-frost-winter.md) | Fully functional |
| 6 Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Top open issues

- **F27-01 (High):** `settleVariableIrrigation` computes `zoneMm = appliedMm * zoneAcres / totalAcres` and `effectiveMm = zoneMm * factor`; two equal neutral zones receive half the ordered depth while rights and energy are charged on the full `appliedMm`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
