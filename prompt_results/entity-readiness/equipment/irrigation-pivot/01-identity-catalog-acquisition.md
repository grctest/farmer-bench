# Stage 1: Identity, catalog and acquisition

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

`buy_machine` reads `irrigation_pivot` from the loaded equipment catalog, charges 12000000c new / 0c used / 0c-per-month lease, mints used units at condition 58 with 2,000 engine hours and applies the 28-day lead only to new units (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`). Cash, machine inventory and NAV post through the ledger once per order.

## Entity-specific checks

- Used purchase is refused with `USED_UNAVAILABLE` (`src/farmbench/tools/registry/machinery.ts` line ~881) and lease with `LEASE_UNAVAILABLE` (line ~1728) because the catalog row has null used/lease prices.
- The 28-day lead is the only acquisition path and delays installation.
- The T2 credential gate (`machineTierAllowedFor`) applies.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
