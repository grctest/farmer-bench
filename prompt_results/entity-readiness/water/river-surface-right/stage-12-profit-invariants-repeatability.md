# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day season using river_surface_right be reconciled and repeated, and do the guard paths (no right, exceeded limit, well capacity, saturated soil, active burst) fail safely with the drought cutoff?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Not verifiable | - |
| Effective | Not verifiable | - |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Right expiry persists and is enforced | `water-rights.ts#ensureFieldWater` (202-207), `#acquireWaterRight` (252) | source-verified | confirmed |
| Drought state is recomputed from events each tick | `#droughtSeverityForState` (310-319) | source-verified | confirmed |
| Burst history persists as an absolute until-day | `#applyBurstToField` (1073-1085), `#burstActive` (1088-1096) | source-verified | confirmed |
| Guard paths are non-destructive | stage 3 evidence | source-verified | confirmed |
| A held right keeps delivering through a drought the catalog says cuts the river off | `water-rights.ts#wellCapacityMm` (297-299) vs `catalog/water.ts#waterSourceDroughtAvailability` (70-90) | source-verified | **RS-01** |
| Profit is not established: no fixed-seed run | - | - | not verified |

## Trace

Intended: seed 1, `realism_v1`, 120-acre pivot field, buy the river right (362,000¢/yr), irrigate stage-weighted depths, pay 11¢ energy, winterise by day 280, handle a drought, compare to an unirrigated control, then a second season for expiry/drought/burst persistence. Source shows the pieces; no runtime evidence was produced.

## Gaps

- Runtime **not re-probed**; economics unproven; the drought sensitivity that defines this entity is not applied to delivery (RS-01).
