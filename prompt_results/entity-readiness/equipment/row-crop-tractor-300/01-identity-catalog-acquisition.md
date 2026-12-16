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

`buy_machine` reads `row_crop_tractor_300` from the loaded equipment catalog, charges 16000000c new / 8400000c used / 360000c-per-month lease, mints used units at condition 58 with 2,000 engine hours and applies the 21-day lead only to new units (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`). Cash, machine inventory and NAV post through the ledger once per order.

## Entity-specific checks

- The ID is absent from `starting_fleet`: `get_machinery_status` shows it only after acquisition.
- `machineTierAllowedFor` refuses a T3 purchase without a persisted `equipment_training` credential or an employed certified worker, returning `TIER_NOT_QUALIFIED` with `manage_workforce certify` as the enabling path.
- The 21-day catalog lead delays `availableYearIndex/Day`; a late order is refused with `LEAD_TIME_EXCEEDS_HORIZON`, but an early-season order that leaves only a few usable weeks is an economic choice, not a guard.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
