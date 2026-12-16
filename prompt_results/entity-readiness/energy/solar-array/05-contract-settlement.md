# Stage 5: Contract settlement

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

Settlement is once per site-year behind an `energy-settlement:` once key; the contracted floor prices the non-export allocation so it is monotone in generation (`src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`).

## Entity-specific checks

- `ENERGY_CONTRACTED_FLOOR_SHARE` 0.4 and the 8c/kWh catalog tariff are published; a second settlement in the same year returns `ALREADY_SETTLED` and pays nothing.

## Findings

- `SO-SETTLE-TIMING` **Medium** - Settlement is not pro-rated by ownership time and has no deadline alert (Historical, not re-verified)

Back to the [pack index](../README.md).
