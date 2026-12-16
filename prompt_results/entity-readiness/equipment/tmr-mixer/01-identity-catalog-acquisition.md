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

`buy_machine` reads `tmr_mixer` from the loaded equipment catalog, charges 3500000c new / 1800000c used / 78000c-per-month lease, mints used units at condition 58 with 2,000 engine hours and applies the 7-day lead only to new units (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`). Cash, machine inventory and NAV post through the ledger once per order.

## Entity-specific checks

- The catalog row is a specialist T1 `construct` asset at 3,500,000c / 1,800,000c / 78,000c with a 7-day lead.
- The starting fleet does not include it, so the T1 path needs no specialist credential but does need cash or lease.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
