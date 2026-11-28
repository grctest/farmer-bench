# Stage 3: Work enabled and compatibility

Entity: `lime_capable_spreader` (Lime-capable spreader). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Partial | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable/recoverable | Pass | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |
| Crop scope is validated at activation, not by caller label | `engine/scheduler/machine-capability.ts:392-430 / 589-618` | source-verified | Pass |

## Complete trace

- `checkMachineConfigure` (engine/machinery.ts:701-794) rejects a power unit below 75 hp (`IMPLEMENT_INCOMPATIBLE`), checks operation capability, and returns switchHours/switchKm (0.5 h attach, 8 kph travel via SWITCH_TRAVEL_KMH).
- `headerCoversCrop` (machinery.ts:797-802) and `machineCapabilityVerdict` (scheduler/machine-capability.ts:392-430, 589-618) enforce crop scope at activation and dispatch (CROP_SCOPE_MISMATCH).
- Operator/crew binding and double-booking: `machineGrounded` (machinery.ts:578), `machineLaidUpForYear` (589), `machineServiceOverdue` (603) and the activation binding path gate capacity.
- Published rate catalog rate null (rate set by lime tool): pinned from `acres_per_hour` (registry-work-orders.ts:760-767) and factored at progress (scheduler/index.ts:945-948).

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
