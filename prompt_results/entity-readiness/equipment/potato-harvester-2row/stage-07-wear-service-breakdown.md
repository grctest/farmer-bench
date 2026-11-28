# Stage 7: Wear, service and breakdown

Entity: `potato_harvester_2row` (Potato harvester (2-row trailed)). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Partial | source-verified |
| Executed | source-only | source-verified |
| Effective | Pass | source-verified |
| Observable/recoverable | Pass | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |
| Wear formula, service countdown, maintenance debit and hazard formula | `engine/machinery.ts#applyMachineWear (232), #machineHoursUntilService (213), #breakdownHazard (266); machinery-system.ts#runScheduledMaintenance (1765)` | source-verified | Pass |

## Complete trace

- `applyMachineWear` (machinery.ts:232-255) = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier) and persists condition, engineHours and recomputed resale.
- `machineHoursUntilService` (213-220) counts down from 100 h; 500 km odometer accumulates at machinery-system.ts:1501-1525; `runScheduledMaintenance` (1765+) debits 2% + 12,000¢ via `machineMaintenanceCostCents` (223-229).
- `breakdownHazard` (266-276) = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10)); the Night system applies a separate combined cap of 0.6 with a SERVICE_DUE notice (1782-1796).

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
