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

`buy_machine` reads `combine_class7` from the loaded equipment catalog, charges 9500000c new / 4987500c used / 213750c-per-month lease, mints used units at condition 58 with 2,000 engine hours and applies the 14-day lead only to new units (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`). Cash, machine inventory and NAV post through the ledger once per order.

## Entity-specific checks

- The unit is in `starting_fleet` at condition 60 and 4,100 h; a bought used unit mints at 58/2,000 h instead.
- The 14-day lead is catalog-driven and refused past the horizon with `LEAD_TIME_EXCEEDS_HORIZON`.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
