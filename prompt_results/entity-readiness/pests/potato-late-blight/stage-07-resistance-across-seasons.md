# Stage 7 — Resistance across seasons

**Status:** PARTIAL — live within the retained work-order history; no explicit
persisted resistance record; projection stays advisory

## Claim

`resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP = 2`,
`RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, `+0.05` tank-mix conflict, plus
`+0.1×(streak−trip+1)` and a `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS = 0.06`
stamp) is live in `agronomy.ts#fieldMoaResistanceDetail` and
`spatial-nutrients-spray-health.ts`. `projectResistanceTrajectory` is advisory
only.

## Evidence matrix

| Gate | Anchor | Finding | Class |
|---|---|---|---|
| Constants | `application-constraints.ts:1800` `RESISTANCE_SAME_MODE_TRIP = 2`; `:1803` `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`; `:1845` `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS = 0.06` | Match prompt | source-verified |
| Spray update | `application-constraints.ts:1814` `resistanceFactorAfterSpray` | Under-dose +0.15; streak ≥2 adds `0.1×(streak−1)`; tank-mix conflict +0.05; clamped 0..1, 3-dp | source-verified |
| Live rebuild | `agronomy.ts:645` `fieldMoaResistanceDetail(workOrders, fieldId)` | Walks completed spray orders in completion order; resets the same-mode streak at each year boundary while keeping the accumulated resistance map; mechanical weed passes subtract `MECHANICAL_RESISTANCE_RELIEF_PER_PASS`; the calculation is pure state. | source-verified |
| Live use | `agronomy.ts` `fieldPestQuality(..., Math.min(0.5, fieldMoaResistance(...)))`; `field-work-resistance.ts#sprayResistanceDecision` blocks at `RESISTANCE_SPRAY_GATE = 0.9` | The resistance factor reduces post-spray efficacy (`max(0.5, 1−resistance)`) and eventually refuses another same-mode pass | source-verified |
| `spatial-nutrients-spray-health.ts` | imports/uses `resistanceFactorAfterSpray` per `lat.md` mapping | Live zone read | source-verified |
| Advisory projection | `pests.ts:1308` `projectResistanceTrajectory`; called only by `observability.ts:3031`; tests | Not settlement | source-verified |
| Cross-season persistence | `fieldMoaResistanceDetail` reads `state.workOrders` (orders are retained in state; no pruning found in tick/scheduler) | A second potato season on the same field sees prior spray orders and a non-zero resistance factor, but there is **no** dedicated persisted resistance field; if work orders were ever archived the carryover would silently reset | source-verified |

## Findings

- No Critical/High defect. The probe of "second season persists" is
  source-derived (work orders retained) and not runtime-probed.
- A cheap hardening would persist the per-field per-mode factor on
  `field.cropQuality`/`extendedSystems` so retention policy cannot reset it.
