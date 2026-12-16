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

- `settleBiogasRevenue` pays flat cash once per year, rejects a duplicate with a specific code, and ignores a caller-supplied amount.

## Findings

- `BG-FEEDSTOCK-FREE` **Medium** - Flat biogas payment survives feedstock loss (Historical, not re-verified)
- `BG-NAV-DELTA` **Medium** - Advertised digesterNavDeltaCents disagrees with computeNav (Historical, not re-verified)

Back to the [pack index](../README.md).
