# Findings and fixes — river surface right (current source)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; no runtime success claimed.

## RS-01 — Burst pipe is not an upfront feasibility rejection [Medium]

- **Evidence**: `engine/water-rights.ts#checkIrrigationFeasibility:360-490` returns six codes excluding `PIPE_BURST_ACTIVE`; the burst gate `#pipeBurstIrrigationGate:795-806` is applied only in `applyIrrigateCompletion:1094-1109`, posting a durable notice with `enablingTool: 'repair_burst_pipe'`.
- **Impact**: a work order can be scheduled while the supply line is burst; failure appears at Night rather than at feasibility, with a wasted order and delayed recovery.
- **Exact fix**: add `pipeBurstIrrigationGate(field, clock)` to `checkIrrigationFeasibility`, returning `PIPE_BURST_ACTIVE` with `burstUntilDay` and the enabling tool.
- **Positive regression**: scheduling on a burst line is rejected synchronously with no work order or state change.
- **Negative regression**: after repair, the order passes and settles once at the surface tariff.

## RS-02 — `get_water_status` omits winterisation and burst state [Medium]

- **Evidence**: `tools/registry/water.ts#get_water_status:109-201` exposes rights/remaining litres, drought severity, per-source availability/capacity/cost and window advice, but no `winterisationStatus` (day 280) or burst fields. Those are in `fieldWaterBudgetView` (`water-rights.ts:1417-1477`, `observability.ts:566`) and `observe-alerts.ts:947-948`.
- **Impact**: the surface right's own deadline/hazard state requires a second tool, a real agent-friction gap for a drought-sensitive source.
- **Exact fix**: append `winterisationStatus(...)` and `pipeBurstIrrigationGate`-derived fields to each `fields[]` row of `get_water_status`.
- **Positive regression**: a field past day 280 with no winterisation shows `overdue: true`, `dueDay: 280` and the repair/winterise tool.
- **Negative regression**: a compliant field shows clean status with no false alert.

## RS-03 — Tariff locked at right purchase [Low]

- **Evidence**: `buy_water_right` stamps `energyCostCentsPerKwh: source.energy_cost_cents_per_kwh` (`tools/registry/water.ts:334-337`); settlement reads the right's tariff with source-type fallbacks (`water-rights.ts:1230-1236`).
- **Impact**: a catalog tariff change after purchase does not affect the existing right. Deterministic and non-exploitable, but the live price authority is the purchase-time value.
- **Exact fix**: document the tariff as a locked contract term or re-read the catalog at settlement with provenance.
- **Positive regression**: a surface right pays `appliedMl × 0.9 kWh/ML × 11¢` at completion.
- **Negative regression**: a denied irrigation posts no energy cash.

## Now-fixed / resolved

- `fieldWaterBudgetView` has a live caller (`tools/registry/observability.ts:566`) — prompt premise false.
- `frostGuardActiveOn` has live callers (`engine/water-operations.ts:339`, `tools/registry/water-operations.ts:215`) — prompt premise false.
- `applyWinteriseCompletion` has live callers; frost protection (18,000¢), burst repair (65,000¢, 21 days) and drainage are wired and dated.

## Non-findings / verified-correct boundaries

`WR-<fieldId>` id, 80 ML annual cap, 0.475 surface drought cutoff, cost/reliability/id selection ordering, setback efficacy and stage weights are source-verified. `yield.ts#waterStressFactor` remains advisory with no production caller; `soil.ts#waterStress` is live.
