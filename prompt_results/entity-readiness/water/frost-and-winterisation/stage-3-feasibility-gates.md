# Stage 3 — Feasibility gates

## Scope

`parcelSupportsIrrigation`, `checkIrrigationFeasibility` and each rejection code
(`NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`,
`WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`,
`BELOW_WILTING_POINT`): specific, non-destructive, next tool named.

## Trace

- **Land gate:** `parcelSupportsIrrigation(features)` (`water-rights.ts:185`)
  returns true only for `irrigation_pivot` or `home_yard`. `ensureFieldWater`
  returns `undefined` when no right exists and the parcel does not support
  irrigation, or when the held right has expired (`expiresYearIndex < yearIndex`).
- **Gate:** `checkIrrigationFeasibility` (`water-rights.ts:718`) order:
  1. `applyBurstFromField` → `PIPE_BURST_ACTIVE` with
     `{ fieldId, burstUntilDay, enablingTool: 'repair_burst_pipe' }` (data).
  2. `ensureFieldWater` → `NO_WATER_RIGHT` (`{ fieldId, reason }`).
  3. soil at/over field capacity → `SOIL_SATURATED`
     (`waterMm`, `fieldCapacityMm`).
  4. bare field below wilting point → `BELOW_WILTING_POINT`.
  5. `acres > right.acres` → `WATER_RIGHT_ACREAGE_EXCEEDED`
     (`permittedAcres`, `requestedAcres`).
  6. `mm > remainingRightMm` → `WATER_RIGHT_EXCEEDED`
     (`remainingMm`, `requestedMm`).
  7. `mm > remaining well capacity` → `WELL_CAPACITY_EXCEEDED` with
     `suggestedMm`, `enablingTool: 'irrigate_field'`, `remedies:
     ['reduce_mm','split_across_days','end_drought']`.
- **Order-time caller:** `assertIrrigationOrderGates`
  (`tools/registry/field-work-irrigation-gates.ts`) runs on every
  `irrigate_field` / `schedule_irrigation` / `schedule_fertigation` order before
  booking; it also refuses `IRRIGATION_ASSET_FAILED` for a failed well/pump.
  On success it returns the lazily `ensureFieldWater`-created water state.
- **Completion re-check:** `applyIrrigateCompletion`
  (`water-rights.ts:1726`) re-runs `applyBurstFromField` and `ensureFieldWater`;
  on a missing/expired right it calls `failIrrigationOrder` and posts nothing.
  On `WATER_RIGHT_EXCEEDED`/capacity it clamps and records an
  `irrigation_allocation` violation rather than charging.
- **Non-destructive:** each rejection returns `state` unchanged (no ledger, no
  water use, no `usedMl` write, no soil change).
- **Observable:** `fieldDecisionProjection` in `observe-alerts.ts` runs a 1 mm
  probe of the same gate and publishes `nextRejectionCode` plus a sentence from
  `WATER_REJECTION_SENTENCES`, refined to `WATER_RIGHT_EXPIRED` when the stored
  right is expired.

## Evidence matrix

| Code | Gate returns code | Non-destructive | Next tool / remedy | Result |
|---|---|---|---|---|
| `NO_WATER_RIGHT` | yes | yes | `buy_water_right` (completion path) | pass (expiry code drift → FW05-04) |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | yes | yes | reduce acres | pass |
| `WATER_RIGHT_EXCEEDED` | yes | yes | buy right / new source | pass |
| `WELL_CAPACITY_EXCEEDED` | yes | yes | `suggestedMm`, `reduce_mm`, `split_across_days`, `end_drought` | pass |
| `PIPE_BURST_ACTIVE` | yes | yes | `repair_burst_pipe` | pass |
| `SOIL_SATURATED` | yes | yes | wait/free drain | pass |
| `BELOW_WILTING_POINT` | yes | yes | (no stand to irrigate) | pass |

## Notable defect

- **FW05-04 (Low):** `checkIrrigationFeasibility` returns `NO_WATER_RIGHT` for an
  expired held right (because `ensureFieldWater` collapses expiry to `undefined`),
  while `applyIrrigateCompletion` and the observation return
  `WATER_RIGHT_EXPIRED`. Fix: inspect the held right in the feasibility gate.

## Status

Evidence class: `source-verified`. Outcome: functional, with one Low code-consistency defect.

