# Stage 5: Recovery and NAV

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

## Recovery and visibility

| Failure | Visible as | Persists | file:line | Evidence |
|---|---|---|---|---|
| Burst blocks watering | `PIPE_BURST_ACTIVE` + durable notice naming `repair_burst_pipe` | `burstUntilDay` (absolute day) across the year boundary | `src/farmbench/engine/water-rights.ts:1123-1137`, `:1692-1707`; `tools/registry/infrastructure.ts:566-624` | source-verified |
| Capacity clamp | `IRRIGATION_CAPACITY_CLAMPED` notice with requested/applied mm | notice in state | `water-rights.ts:1762-1778` |
| Allocation over-request | `irrigation_allocation` violation recorded | compliance ledger | `water-rights.ts:1784-1795` |
| Pivot not uniform | `PIVOT_UNIFORMITY` notice with missed share | notice | `water-rights.ts:1940-1957` |
| No right | `NO_WATER_RIGHT` at order time; next rejection sentence in field status | - | `water-rights.ts:681-687`; `src/farmbench/engine/observe-alerts.ts:3090-3126` |

Each rejection is non-destructive and names an enabling tool (`buy_water_right`,
`repair_burst_pipe`, `irrigate_field`, or `manage_water_ops`). Retry works once
the prerequisite is cleared.

## NAV

- Water right: `waterRightCapitalCents` prices `acres x 1,000 c` per unexpired
  right (`src/farmbench/engine/scoring.ts:369`, `:413-428`, `:850`) - once.
- Pivot: there is no pivot-specific NAV bucket (grep of `pivot` in
  `scoring*.ts` returns nothing). A pivot is valued only as a machinery record
  (`irrigation_pivot` in `src/farmbench/catalog/data/equipment.json:528`) inside
  the machinery bucket.

**SEAM-03 (Low):** a field whose `irrigation_pivot` feature is its only pivot
evidence has no priced pivot asset; `servicePivot` can then set
`pivotUniformityPct` and `hasIrrigationSystem` becomes true without any capital
being carried. Fix: either price the pivot from the parcel feature at the
catalog rate, or require a machinery record before servicing.

Stage verdict: **fully functional** with SEAM-03.
