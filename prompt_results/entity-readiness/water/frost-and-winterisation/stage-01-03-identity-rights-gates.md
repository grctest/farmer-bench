# Stages 1-3: identity & hazard state, right acquisition, feasibility gates

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime not re-probed.

## Stage 1 - Identity and hazard state

The hazards are dated field state, not catalog sources. `PersistedFieldState` carries
`winterisedYearIndex`, `winterisedDay`, `burstUntilDay`, `burstCostPosted`,
`frostGuardOrdinal`, `frostGuardSurvivalFactor` and `pivotUniformityPct`
(`src/farmbench/engine/state/field-state.ts:217-218` and the field state declaration).

| Concern | Symbol (file:line) | Evidence |
|---|---|---|
| Day-280 deadline | `WINTERISATION_DEADLINE_DAY` water-rights.ts:927 | source-verified |
| Winterised/overdue status from state | `winterisationStatus` water-rights.ts:959 | source-verified |
| Active burst flag | `burstActive` water-rights.ts:1035 | source-verified |
| 21-day window stamp | `burstPipeOutcome` water-rights.ts:991-1009 | source-verified |
| Public status | `get_winterisation_status` infrastructure.ts:539 | source-verified |

`winterisationStatus` derives `winterised` from `winterisedYearIndex`/`winterisedDay`
against the clock and sets `overdue = !winterised && day > 280`.
`get_winterisation_status` (infrastructure.ts:545-592) reads persisted state and
publishes `deadlineDay`, `daysUntil`, `burstActive`, `burstUntilDay` and the next
enabling tool (`repair_burst_pipe` when burst, else `winterise_irrigation`). It filters
to fields with `hasIrrigationSystem` (water-rights.ts:1114). Verified.

## Stage 2 - Right acquisition and cost

`buy_water_right` (tools/registry/water.ts:246) resolves a catalog source, validates
`years` (1..MAX), computes price at registry/water.ts:296-300:

```
annual_limit_ml*2,500*years + max_flow_lpm*100*years + field.acres*1,000
```

This is handler-derived - the price uses `source` catalog values and `field.acres`
(persisted), never a caller price. `acquireWaterRight` (water-rights.ts:222) writes
`id = WR-<fieldId>` (permitId), `acres = field.acres`, `expiresYearIndex = year +
max(1, years)` (line 249) and a matching `WELL-<fieldId>` well. Cash posts once via
`postLedgerEntry` (registry/water.ts:389-397) debiting `land`, crediting `cash`.

Caller cannot forge a larger limit or longer term: the limit comes from the catalog
`source`, the term is clamped by `MAX_WATER_RIGHT_YEARS` (registry/water.ts:276) and
`acquireWaterRight` re-applies `max(1, years)`. Verified.

**WF-01 re-check:** the `acres` argument is validated (`acres <= field.acres`,
registry/water.ts:268) but then listed in `ignoredArgs` (registry/water.ts:290) and is
unused for both price (line 299 uses `field.acres`) and right size (water-rights.ts:245
uses `field.acres`). A caller cannot underpay or obtain a smaller-than-field right.
The argument is a misleading no-op rather than a money exploit - see `WF-01` in
findings (Low).

## Stage 3 - Feasibility gates

`checkIrrigationFeasibility` (water-rights.ts:640) is the single order/settlement gate.
Code paths, in order:

| Rejection code | Condition (file:line) | Non-destructive? |
|---|---|---|
| `PIPE_BURST_ACTIVE` | `applyBurstFromField` blocked, water-rights.ts:655-670 | yes, returns state untouched |
| `NO_WATER_RIGHT` | `ensureFieldWater` undefined, :678 | yes |
| `SOIL_SATURATED` | `waterMm >= fieldCapacityMm`, :690 | yes |
| `BELOW_WILTING_POINT` | below wilting and no stand, :702 | yes |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | `acres > right.acres`, :719 | yes |
| `WATER_RIGHT_EXCEEDED` | `mm > remainingRightMm`, :734 | yes |
| `WELL_CAPACITY_EXCEEDED` | `mm > capacityMm`, :750 | yes |

`parcelSupportsIrrigation` (water-rights.ts:108) requires `irrigation_pivot` or
`home_yard` features. Every rejection returns `{ ok:false, code, data }` carrying a
reason/fieldId and no mutated state. The burst gate is shared with settlement
(`applyIrrigateCompletion` reads `applyBurstFromField`), so a field cannot be feasible
at order time and watered at settlement. Verified.

## Stage verdicts
- Stage 1: **fully functional** (source-verified).
- Stage 2: **fully functional**, with `WF-01` misleading-acres Low finding.
- Stage 3: **fully functional** (all named codes present, non-destructive).
