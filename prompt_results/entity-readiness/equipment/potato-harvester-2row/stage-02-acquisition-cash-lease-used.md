# Stage 2: Acquisition: cash, lease and used condition

Entity: `potato_harvester_2row` (Potato harvester (2-row trailed)). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Partial | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable/recoverable | Partial | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |
| Used condition 58 / 2000 h lowers price, rate and raises hazard | `engine/machinery.ts#USED_MACHINE_CONDITION (512); registry/machinery.ts:1204-1234; engine/machinery.ts#machineWorkRateFactor (286), #breakdownHazard (266)` | source-verified | Pass |

## Complete trace

- Handler: `buy_machine` (registry/machinery.ts:975-1310) -> `buyMachine` (engine/equipment-acquisition.ts:53-80) debits exactly once and guards cash (registry/machinery.ts:1188-1194).
- Lead gate: `LEAD_TIME_EXCEEDS_HORIZON` at lines 1012-1027; `OUTSIDE_LIFTING_WINDOW` at 183-218 for the beet set only.
- Lease: `leaseMachineCostCents` (equipment-acquisition.ts:107-112) = monthly × months; this entity's published figure is 153,000¢/month.
- Used condition 58 / 2000 h: `USED_MACHINE_CONDITION = 58` (machinery.ts:512), stamped at registry/machinery.ts:1204-1234 via `realisticResaleValueCents`.
- Settlement: `postLedgerEntry` posts the cash/asset pair once; `assertStateInvariants` now also runs post-invoke in the dispatcher (dispatcher.ts:1513).

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
