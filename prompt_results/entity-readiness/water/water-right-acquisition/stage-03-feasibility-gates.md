# Stage 3 - Feasibility gates

**Stage question:** Are `parcelSupportsIrrigation`, `checkIrrigationFeasibility` and every rejection code specific, non-destructive and paired with an actionable next tool?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| A parcel supports irrigation only with `irrigation_pivot` or `home_yard` unless a right already exists | `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation` (111-119); `#ensureFieldWater` (198-201) | source-verified | confirmed |
| Feasibility gates, in order: burst, no right, saturated, below wilting, acreage, annual limit, well capacity | `#checkIrrigationFeasibility` (643-760) | source-verified | confirmed |
| Every named code is returned with detail: `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` | `#checkIrrigationFeasibility` (658-760) | source-verified | confirmed |
| Capacity rejection names remedies and an enabling tool | `#checkIrrigationFeasibility` (735-760) | source-verified | confirmed |
| Order-time gate shared by irrigate, schedule_irrigation and schedule_fertigation | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` (60-140) | source-verified | confirmed |
| Settlement re-reads the same burst gate | `#applyBurstFromField` (1670-1707); `#applyIrrigateCompletion` (1692-1707) | source-verified | confirmed |
| Rejections are non-destructive: no state change on refusal | `field-work-irrigation-gates.ts` (returns `state` unchanged per code); `water-rights.ts` (1670-1742) | source-verified | confirmed |

## Trace

Order creation → `assertIrrigationOrderGates` → `checkIrrigationFeasibility` (burst → right → soil → acreage → limit → capacity) → refusal with code and enabling tool, or `water` persisted on the order. Completion re-checks burst and clamps to remaining limit/capacity with a disclosure notice.

## Gaps

- None source-verified.
