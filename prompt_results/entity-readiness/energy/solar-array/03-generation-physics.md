# Stage 3: Generation physics

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

Generation is metered from persisted capacity and weather; `settleEnergyContracts` is the single kWh authority and pays the on-farm contracted share, sending only the exported share to the separate power-export meter (`src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`).

## Entity-specific checks

- `energyKwhForDay = capacityKw x performanceRatio x solarMj / 3.6` and `energyCapacityFactor = clamp(condition/100, 0, 1)` reach a persisted meter; a caller cannot supply kWh at settlement.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
