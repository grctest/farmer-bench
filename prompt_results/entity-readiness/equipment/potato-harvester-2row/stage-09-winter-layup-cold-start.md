# Stage 9: Winter lay-up and cold start

Entity: `potato_harvester_2row` (Potato harvester (2-row trailed)). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Partial | source-verified |
| Executed | source-only | source-verified |
| Effective | Pass | source-verified |
| Observable/recoverable | Partial | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |
| Lay-up 8,500¢, 8%/6-night exposure cap, cold-start 0.25 | `machinery-system.ts:1496,1582-1679,1733; machinery.ts#machineColdExposureLossPct (1331), #coldStartFailureRisk (1307)` | source-verified | Partial |

## Complete trace

- `applyMachineLayUp` (machinery-system.ts:1582-1679) posts 8,500¢ (MACHINE_LAY_UP_COST_CENTS line 1496) and stamps laidUp/layUpYearIndex; prerequisites are COMMON-08.
- `machineColdExposureLossPct` (machinery.ts:1331-1348) caps at 8%/night and `createMachinerySystem` suppresses exposure after 6 nights (machinery-system.ts:1733).
- `coldStartFailureRisk` (machinery.ts:1307-1313) = 0.25 with summer diesel in freezing conditions, 0 with winter diesel.

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
