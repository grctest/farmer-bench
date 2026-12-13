# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day season on domestic_well be reconciled (right, energy, frost, winterisation, burst) against the yield gained, repeated for persistence, and shown to fail safely on every guard?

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
| Right expiry is persisted and enforced | `water-rights.ts#ensureFieldWater` (202-207); `#acquireWaterRight` (252) | source-verified | confirmed |
| Drought severity is recomputed from active events each tick | `#droughtSeverityForState` (310-319) | source-verified | confirmed |
| Burst history is persisted as an absolute until-day | `#applyBurstToField` (1073-1085), `#burstActive` (1088-1096) | source-verified | confirmed |
| Guard paths are non-destructive | stage 3 evidence | source-verified | confirmed |
| Energy cost is economically negligible at the published rate | stage 5 arithmetic (≈0.13¢/acre-mm) | source-verified arithmetic | calibration note |
| Profit is not established: no fixed-seed run | - | - | not verified |

## Trace

Intended: seed 1, `realism_v1`, 40-acre home field (home_yard), buy domestic_well for one year (117,500¢), irrigate at stage-weighted depths, pay energy, winterise by 280, optionally burst/repair, compare yield to an unirrigated control, then a second season for expiry/drought/burst persistence. Source shows the pieces; no runtime evidence was produced.

## Gaps

- Runtime **not re-probed**. Technical support is source-established except DW-01; economics are unproven and the energy term is negligible by calibration.
