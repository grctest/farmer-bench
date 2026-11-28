# Findings and fixes — domestic well (current source)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; no runtime success claimed.

## WA-01 — Burst pipe is not an upfront feasibility rejection [Medium]

- **Evidence**: `engine/water-rights.ts#checkIrrigationFeasibility:360-490` returns `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` but not `PIPE_BURST_ACTIVE`. The burst gate `pipeBurstIrrigationGate:795-806` is applied only in `applyIrrigateCompletion:1094-1109` at work-order completion, producing a durable notice and `enablingTool: 'repair_burst_pipe'`.
- **Impact**: an agent can create and schedule an irrigation order while the line is burst; the failure is deferred to Night instead of a specific synchronous rejection, adding friction and a wasted work order.
- **Exact fix**: call `pipeBurstIrrigationGate(field, clock)` inside `engine/water-rights.ts#checkIrrigationFeasibility` and return `PIPE_BURST_ACTIVE` with `burstUntilDay`/enabling tool; keep the completion gate as a second line of defense.
- **Positive regression**: scheduling irrigation on a burst line is rejected immediately with no work order and no state change.
- **Negative regression**: after `repair_burst_pipe` clears the stamp, the same order passes feasibility and settles once.

## WA-02 — `get_water_status` omits winterisation and burst state [Medium]

- **Evidence**: `tools/registry/water.ts#get_water_status:109-201` returns rights/remaining litres, drought severity, source availability/capacity/cost, recommendation, window advice and fields — but no `winterisationStatus` (day 280) or burst-pipe fields. Those live in `fieldWaterBudgetView` (`water-rights.ts:1417-1477`, exposed via `tools/registry/observability.ts:566`) and `observe-alerts.ts`.
- **Impact**: hidden scarcity of the winterisation deadline and active burst makes the source a partial readout; the agent must open a second tool to see due/overdue state.
- **Exact fix**: add `winterisationStatus({...field.winterisedYearIndex, day: clock.day})` and `pipeBurstIrrigationGate`-derived fields to each `fields[]` row of `get_water_status`.
- **Positive regression**: a field past day 280 without winterisation shows `overdue: true`, `dueDay: 280` and the enabling tool in the primary status tool.
- **Negative regression**: a winterised, non-burst field shows clean status and no false alert.

## WA-03 — Tariff locked at right purchase [Low]

- **Evidence**: `buy_water_right` stamps `energyCostCentsPerKwh: source.energy_cost_cents_per_kwh` onto the right (`tools/registry/water.ts:334-337`); settlement reads `right.energyCostCentsPerKwh` with source-type fallbacks (`water-rights.ts:1230-1236`) rather than re-reading the catalog.
- **Impact**: a catalog tariff change after purchase does not reach existing rights. Deterministic and non-exploitable, but the live price authority is the purchase-time value.
- **Exact fix**: document the tariff as a locked contract term, or re-read the catalog tariff at settlement with provenance.
- **Positive regression**: a purchased well right pays `appliedMl × 1.8 kWh/ML × 12¢` at completion.
- **Negative regression**: a denied irrigation (`NO_WATER_RIGHT`/burst/capacity) posts no energy cash.

## Now-fixed / resolved

- `fieldWaterBudgetView` has a live caller (`tools/registry/observability.ts:566`) — prompt premise false.
- `frostGuardActiveOn` has live callers (`engine/water-operations.ts:339`, `tools/registry/water-operations.ts:215`) — prompt premise false.
- `applyWinteriseCompletion` is called by water operations despite the "integration-owned" doc note; frost protection (`frostProtectionOutcome`, 18,000¢, lift 0.35/0.2) and burst repair (65,000¢, 21-day window) are live and dated.

## Non-findings / verified-correct boundaries

`WELL-<fieldId>` id, 1,440-min capacity math, 25 ML annual cap, volume/energy/stage weights, setback efficacy at settlement and per-zone drainage interaction are all source-verified. `yield.ts#waterStressFactor` is advisory with no production caller; live `soil.ts#waterStress` reaches yield.
