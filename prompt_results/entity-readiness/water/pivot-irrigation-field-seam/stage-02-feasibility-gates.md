# Stage 2: Feasibility gates

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

`checkIrrigationFeasibility` (`src/farmbench/engine/water-rights.ts:643-779`)
runs before any soil or ledger write, in this order:

| Gate | Code | file:line | Evidence |
|---|---|---|---|
| Winter burst (physical stamp) | `PIPE_BURST_ACTIVE` | `water-rights.ts:658-673` | source-verified |
| No held right | `NO_WATER_RIGHT` | `:674-687` | source-verified |
| Saturated soil | `SOIL_SATURATED` | `:692-704` | source-verified |
| Bare field below wilting | `BELOW_WILTING_POINT` | `:705-721` | source-verified |
| Acres over the right | `WATER_RIGHT_ACREAGE_EXCEEDED` | `:722-733` | source-verified |
| Annual volume | `WATER_RIGHT_EXCEEDED` | `:734-748` | source-verified |
| Well capacity (drought-adjusted) | `WELL_CAPACITY_EXCEEDED` | `:749-769` | source-verified |

The gate is shared by `irrigate_field`, `schedule_irrigation` and
`schedule_fertigation` through `assertIrrigationOrderGates`
(`src/farmbench/tools/registry/field-work-irrigation-gates.ts:32-143`), and it
uses the passed clock (`yearIndex`/`day`) rather than a caller label. Every
rejection returns the original state with a code and data; none writes soil
water or cash.

**SEAM-01 (Low):** on success the tool commits
`water: feasibility.water` (`field-work-irrigation-gates.ts:133-135`).
`checkIrrigationFeasibility` calls `ensureFieldWater` (`water-rights.ts:674-680`),
which normalizes the yearly allocation reset and can lazily create a default
`WR-<field>` right and `WELL-<field>` well for a pivot/home_yard parcel
(`water-rights.ts:180-216`). So a check mutates water state even if the booked
order is later cancelled. It is persisted, bounded and idempotent, but the gate
is not observation-only.

Stage verdict: **fully functional** with SEAM-01.
