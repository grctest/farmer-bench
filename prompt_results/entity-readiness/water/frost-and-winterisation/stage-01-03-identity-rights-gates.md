# Stages 1-3: identity & hazard state, right acquisition, feasibility gates

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime **not re-probed**. Evidence is source-verified
unless labelled otherwise.

## Stage 1 - Identity and hazard state

Frost, winterisation and burst are dated field state, not catalog sources.

| Concern | Symbol (file:line) | Evidence |
|---|---|---|
| Day-280 deadline | `WINTERISATION_DEADLINE_DAY` `src/farmbench/engine/water-rights.ts:951` | source-verified |
| Winterised/overdue status from persisted state | `winterisationStatus` `water-rights.ts:991-1005` | source-verified |
| Active-burst flag (absolute-day compare) | `burstActive` `water-rights.ts:1065-1073` | source-verified |
| 21-day window stamp | `burstPipeOutcome` `water-rights.ts:1021-1040` (`absoluteDay + BURST_REPAIR_WINDOW_DAYS` at :1031-1034) | source-verified |
| Repair cost authority | `BURST_PIPE_REPAIR_COST_CENTS = 65_000` `water-rights.ts:965`; `BURST_REPAIR_WINDOW_DAYS = 21` `:968` | source-verified |
| Persisted field seams | `winterisedYearIndex`/`winterisedDay` `src/farmbench/engine/state/field-state.ts:213-214`; `frostGuardOrdinal`/`frostGuardSurvivalFactor` `:217-218`; `burstUntilDay` `:272`; `burstCostPosted` declared via module augmentation in `water-rights.ts:29-39` | source-verified |
| Public status | `get_winterisation_status` `src/farmbench/tools/registry/infrastructure.ts:566-624` (deadline, daysUntil, burstActive/burstUntilDay, enablingTool) | source-verified |

`winterisationStatus` derives `winterised` only from the *current* crop year's
stamp and sets `overdue = !winterised && day > 280`. `burstActive` uses
`yearIndex*365+day < burstUntilDay`, so the window survives the year boundary.
`get_winterisation_status` filters to `hasIrrigationSystem` fields
(`water-rights.ts:1144-1158`). Stage verdict: **fully functional**.

## Stage 2 - Right acquisition and cost

`buy_water_right` (`src/farmbench/tools/registry/water.ts:316-490`) resolves a
catalog source and prices it at `registry/water.ts:371-375`:

```
annual_limit_ml*2_500*years + max_flow_lpm*100*years + field.acres*1_000
```

- `acquireWaterRight` (`water-rights.ts:225-277`) writes `id = WR-<fieldId>`
  (`permitId`, :245-253), `acres = field.acres`, and
  `expiresYearIndex = yearIndex + max(1, years)` (:252); the matching well is
  `WELL-<fieldId>` (:254-261).
- Price, limit and term are handler-derived: the limit is the catalog
  `source.annual_limit_ml`, `years` is capped by `MAX_WATER_RIGHT_YEARS = 10`
  (`registry/water.ts:48`, checked :346), and the caller cannot supply a price.
- Cash posts once (`postLedgerEntry`, `registry/water.ts:455-470`) debiting
  `land` and crediting `cash`; no inventory is touched.

`acres` is validated (`<= field.acres`, `registry/water.ts:340-347`) and then
listed in `ignoredArgs` (:359-365), while price and right size use `field.acres`.
Re-verified: **not a money exploit** (no underpay, no smaller-than-field right),
but a misleading no-op argument - **WF-01** (Low).

Stage verdict: **fully functional** with WF-01.

## Stage 3 - Feasibility gates

`checkIrrigationFeasibility` (`water-rights.ts:643-779`) is the single
order/settlement gate. Codes, in evaluation order:

| Code | Condition (file:line) | Non-destructive? |
|---|---|---|
| `PIPE_BURST_ACTIVE` | `applyBurstFromField` blocked `water-rights.ts:658-673` | yes; state untouched |
| `NO_WATER_RIGHT` | `ensureFieldWater` returned undefined `:674-687` | yes |
| `SOIL_SATURATED` | `waterMm >= fieldCapacityMm` `:692-704` | yes |
| `BELOW_WILTING_POINT` | below wilting with no stand `:705-721` | yes |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | `acres > right.acres` `:722-733` | yes |
| `WATER_RIGHT_EXCEEDED` | `mm > remainingRightMm` `:734-748` | yes |
| `WELL_CAPACITY_EXCEEDED` | `mm > capacityMm` `:749-769` | yes |

`parcelSupportsIrrigation` (`water-rights.ts:111-119`) requires
`irrigation_pivot` or `home_yard` - but only when no right exists: a purchased
right survives without parcel features (`ensureFieldWater` comment and
:198-207), which is documented intent rather than a bypass of a held right.

The burst gate is shared with settlement (`applyIrrigateCompletion` reads the
same `applyBurstFromField`, `water-rights.ts:1692-1707`), so a field cannot be
feasible at order time and watered at settlement.

Minor drift (**FW-08**, Low): an *expired* right yields `NO_WATER_RIGHT` at
order time because `ensureFieldWater` returns undefined (:202-207), while the
settlement path distinguishes `WATER_RIGHT_EXPIRED`
(`applyIrrigateCompletion` :1716-1722) and the observation refines the code.
Both point at `buy_water_right`, so the path is actionable but less specific.

Stage verdict: **fully functional**.
