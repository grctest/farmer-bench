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

`buy_machine` reads `baler_hay_equipment` from the loaded equipment catalog, charges 3500000c new / 1837500c used / 78750c-per-month lease, mints used units at condition 58 with 2,000 engine hours and applies the 7-day lead only to new units (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`). Cash, machine inventory and NAV post through the ledger once per order.

## Entity-specific checks

- `baler_hay_equipment` appears once in `src/farmbench/catalog/data/equipment.json` (tier T1, 75 hp where stated, capabilities bale_straw and bale_forage).
- Lead time is catalog-driven via `equipmentLeadTimeDays`; used units take 0 days and the order is refused with `LEAD_TIME_EXCEEDS_HORIZON` if it cannot deliver inside the year.
- Machine ids come from the persisted issued-id set (`nextMachineId`); a caller `machineId` is echoed in `ignoredArgs`.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
