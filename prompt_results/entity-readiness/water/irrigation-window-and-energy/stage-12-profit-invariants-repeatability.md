# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day scheduling season be reconciled through purchase, volume × tariff, stage-weighted yield gain and the limit/capacity guard paths, and repeated?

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

## Evidence Matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Stage weight changes the effective soil water gain (1.5 vs 0.7) | `water-rights.ts#irrigationStageWeight` (851-875); `#applyIrrigateCompletion` (1816-1830) | source-verified | confirmed |
| Capacity and annual limit guard paths are specific | `#checkIrrigationFeasibility` (711-760) | source-verified | confirmed |
| The energy bill is integer cents and posts once | `#applyIrrigateCompletion` (1845-1875) | source-verified | confirmed |
| Drought state persists and is recomputed per tick | `#droughtSeverityForState` (310-319) | source-verified | confirmed |
| Energy is economically negligible | `#irrigationEnergyKwh` (793-806), `#irrigationEnergyCostCents` (812-829) | source-verified arithmetic | **IEW-02** |
| Profit is not established: no fixed-seed run | - | - | not verified |

## Trace

Intended: seed 1, `realism_v1`, opening field, buy a right, irrigate at flowering (1.5) and at planted (0.7), compare soil water and yield, hit `WATER_RIGHT_EXCEEDED`/`WELL_CAPACITY_EXCEEDED`, second season. Source shows the math; no runtime evidence was produced.

## Gaps

- Runtime **not re-probed**; economics unproven.
