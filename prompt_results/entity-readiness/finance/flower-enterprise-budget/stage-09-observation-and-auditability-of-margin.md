# Stage 09 — Observation and auditability of the margin

**Verdict: Not functional for the enterprise margin (FBE-03).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `buildObservation` reports per-cut revenue, cumulative costs, cull share, demand headroom and net margin | `engine/observe.ts#buildObservation` | Grep for `flower|bunch|florist` in `observe.ts` returns only `floweringHotDays` (a weather field); **no flower enterprise row** | S |
| Generic channel/field readouts | `get_field_status`, `get_inventory`, `get_crop_guide`, `get_nav_breakdown` | Show stand stage, lots, grades and NAV — not a bunch-based margin | S |

## Complete trace

- **Tool / schema**: no enterprise-budget tool; `get_field_budget` is caller-supplied plan economics (CA `crops.md#Tillage strategy`).
- **Handler / engine mutation**: none.
- **Scheduler / Night caller**: `buildObservation` rebuilt per provider round (CA `tools.md#Observations`).
- **Persisted state / invariants**: no persisted flower cost accumulator (FBE-04).
- **Observation / alert**: missing margin, demand headroom and cull share — an agent cannot manage the enterprise bottom line from observations.
- **Exact fix FBE-03**: add a `flowerEnterprise` view to `engine/observe.ts#buildObservation` built from a persisted per-cut accumulator (FBE-04) plus `settledLotPriceCents` and the florist capacity counter; include `perCutRevenueCents`, `cumulativeCostCents`, `cullShare`, `demandHeadroomBunches`, `netMarginCents`, and enabling tools (`hold_flowers`, `sell_direct`).
- **Positive regression**: after a graded cut sale, observation reports positive revenue and non-zero costs; net margin equals revenue minus posted costs.
- **Negative regression**: a cull lot never raises florist_a revenue; a capacity-blocked sale shows zero new revenue and unchanged cost.
- **Evidence class**: S; no runtime probe.
