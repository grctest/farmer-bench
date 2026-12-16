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

- Wind settlement is `capacityKw x performanceRatio x 8760 x windMultiplier`; the solar `energyKwhForDay` helper is not credited for wind, and a caller cannot supply kWh at settlement.

## Findings

- `WI-CUBIC` **Medium** - Wind power uses a linear mean multiplier with no cubic curve (Historical, not re-verified)

Back to the [pack index](../README.md).
