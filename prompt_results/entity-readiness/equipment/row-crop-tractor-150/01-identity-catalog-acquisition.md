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

`buy_machine` reads `row_crop_tractor_150` from the loaded equipment catalog, charges 7000000c new / 3675000c used / 157500c-per-month lease, mints used units at condition 58 with 2,000 engine hours and applies the 7-day lead only to new units (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`). Cash, machine inventory and NAV post through the ledger once per order.

## Entity-specific checks

- The unit is in `starting_fleet` at condition 55 and 5,800 h, above the 40 grounding floor.
- A new T2 order carries the catalog 7-day lead; `machineTierAllowedFor` gates T2 acquisition on a persisted `equipment_training` credential.
- An order placed too late in the year is refused with `LEAD_TIME_EXCEEDS_HORIZON` before cash moves.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
