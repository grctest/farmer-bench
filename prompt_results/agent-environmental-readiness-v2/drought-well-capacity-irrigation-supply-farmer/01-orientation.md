# Stage 1 — Orientation

**Question.** Does the water readout expose drought severity, discounted well capacity and
pumping energy before an order is planned?

## Verdict

**Yes for severity, discounted capacity and tariff; the planned-pass energy projection is
blocked by the published schema.** Evidence: `runtime-probed` (seed 1, domestic well on
`F-001`), `doc-verified`, `source-verified`.

## What the agent can read before planning

On seed 1, buying a 1-year `domestic_well` right on `F-001` (40 acres, `home_yard`)
persists a 138 LPM well, 25 ML annual limit, pump efficiency 0.65 and 1.8 kWh/ML, and
posts 117,500 cents (`buy_water_right` → `OK`). `get_water_status` then publishes (probe
`probe-readout-gates-energy.seed1.ts`):

| Readout | No drought | High drought | Source |
|---|---|---|---|
| `fields[].wellCapacityMmAtAcres` | 1.228 | 0.921 | `wellCapacityMm` shared by gate + settlement |
| `sources[domestic_well].droughtSeverity` | 0 | 1 | `droughtSeverityForState` |
| `sources[domestic_well].availabilityFactor` | 1 | 0.75 | `waterSourceDroughtAvailability` |
| `sources[domestic_well].capacityLpm` | 138 | 104 | drought-cut capacity |
| `sources[domestic_well].costCentsPerMl` | 22 | 22 | catalog ideal tariff |
| `sources[domestic_well].settledCostCentsPerMl` | 33.23 | 33.23 | pump-efficiency settled tariff |
| `fields[].plannedMm` projection | *rejected* | *rejected* | closed input schema (F-03) |

`get_observation` gives the same field-level picture: `fields[0].waterBudget.droughtSeverity`
(0 → 1), `waterBudget.sources[].availabilityFactor` / `reliableFlowLpm`,
`waterService.flowPerHour` (8,280 → 6,210 L/h), `waterService.dailyCapacityMm`
(1.23 → 0.92), and `waterService.droughtSeverity` (0 → 1). `waterService.status` flips
`ok` → `blocked` when the 1 mm probe is infeasible.

Doc anchor: [[lat.md/land-water.md#Water rights]] ("the observation projects one read-only
`FieldWaterServiceObservation` block per field … from those same engine fields") and
[[lat.md/land-water.md#Irrigation timing]] (`fieldWaterBudgetView` publishes well capacity
and window advice without opening a water tool).

## Where the readout is incomplete or misleading

1. **Planned-pass energy projection unreachable** (`runtime-probed`). The
   `get_water_status` handler reads `plannedMm` and `plannedAcres` and would publish
   `projectedEnergyCostCents` (`src/farmbench/tools/registry/water.ts:127` and `:270`), but
   the tool has no `inputSchema`, so `toolViewFor` defaults to
   `{type:'object', additionalProperties:false}` (`src/farmbench/tools/registry.ts:1168`).
   Calling it with `{plannedMm:1, plannedAcres:40}` returns `VALIDATION_ERROR`,
   "must NOT have additional properties". The agent can still price energy from
   `settledCostCentsPerMl` (33.23), but the documented per-pass projection is not reachable
   (F-03).
2. **Design vs discounted capacity share one readout.** `waterBudget.wellCapacityLpm`
   stays 138 (design) during a severity-1 drought while `waterService.flowPerHour` drops to
   6,210 L/h (103.5 LPM). The field-level `wellCapacityMmAtAcres` is correctly discounted;
   an agent reading only `waterBudget.wellCapacityLpm` would wrongly plan full delivery
   (F-06).
3. **Observation tariff is ideal-energy only.** `waterBudget.sources[].costCentsPerMl` = 22
   while the settled bill divides by 0.65 pump efficiency (`settledCostCentsPerMl` = 33.23).
   Only `get_water_status` exposes the settled rate; the observation carries the 34% lower
   number without the label (F-06).

## How to fix

- Add an `inputSchema` to `get_water_status` declaring `plannedMm` and `plannedAcres`, or
  expose the forward pass as a separate read tool; add a probe/test that asserts the
  projection is reachable.
- Publish `droughtAdjustedWellCapacityLpm` beside `wellCapacityLpm` in the observation
  `waterBudget`, and add `settledCostCentsPerMl` to the observation source view.

