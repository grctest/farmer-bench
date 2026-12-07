# Stages 1-2: machine authority, feasibility gates

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Stage 1 - Machine authority

`servicePivot` (`src/farmbench/engine/water-operations.ts:600`) restores uniformity by
`PIVOT_SERVICE_GAIN = 8` points (`:70`) for `PIVOT_SERVICE_COST_CENTS = 6_000` (`:59`),
capped at 100, rejecting `ALREADY_CONTAINED` at >= 100 (`:611`) and
`INSUFFICIENT_FUNDS` (`:607`). Reached through `manage_water_ops` action service_pivot
(`tools/registry/water-operations.ts:211`).

`pivotUniformityFactor` (`engine/water-rights.ts:883`) publishes `factor` (1 at >= 85%,
else `max(0.5, 0.55+pct/200)`) and `clogged` (< 70). It is consumed at settlement
(`water-rights.ts:1729`) and by `walkPivotInspection` (`:909`).

A broken pivot cannot act as a full applicator: at settlement the delivered depth is
multiplied by `uniformityFactor` (`water-rights.ts:1747-1748`), and a clogged pass emits
a `PIVOT_UNIFORMITY` notice (`:1854-1871`).

**Weaknesses (see findings):**
- `P7-1` (High): `inspect_pivot` with `service:true` sets uniformity to 95 for free
  (`tools/registry/field-work.ts:525-549`, no ledger post), while `service_pivot` charges
  6,000 c for +8. Two outlets for one capability with different gates.
- `P7-2` (Medium): `servicePivot` treats an unmetered pivot as 70% (`:610`), so one paid
  service leaves it at 78% - still clogged - from a fabricated baseline.

## Stage 2 - Feasibility gates

`checkIrrigationFeasibility` (`engine/water-rights.ts:640`) runs before any soil or
ledger write and rejects, in order: `PIPE_BURST_ACTIVE` (shared burst gate, `:655`),
`NO_WATER_RIGHT` (`:678`), `SOIL_SATURATED` (`:690`), `BELOW_WILTING_POINT` (`:702`),
`WATER_RIGHT_ACREAGE_EXCEEDED` (`:719`), `WATER_RIGHT_EXCEEDED` (`:734`),
`WELL_CAPACITY_EXCEEDED` (`:750`). The clock passed in is the state-derived
`yearIndex`/`day`, and the drought cut uses `droughtSeverityForState`. Every rejection
returns `state` untouched with a typed code and data. The order-time gate is
`assertIrrigationOrderGates` (`tools/registry/field-work-irrigation-gates.ts`).

Verified: no rejection path mutates state or posts cash.

## Stage verdicts
- Stage 1: partially functional (P7-1, P7-2).
- Stage 2: fully functional.
