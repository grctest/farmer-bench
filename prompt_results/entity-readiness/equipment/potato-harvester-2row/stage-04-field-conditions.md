# Stage 4: Best and worst field conditions

Entity: `potato_harvester_2row` (Potato harvester (2-row trailed)). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | source-only | source-verified |
| Effective | Pass | source-verified |
| Observable/recoverable | Partial | source-verified |
| Settled/durable | n/a | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |
| Weather multipliers 2.5/1.6/1.5 and cold-season wearFactor 2 | `engine/machinery.ts#weatherWearMultiplier (152), constants 136/138/140/146` | source-verified | Pass |

## Complete trace

- `weatherWearMultiplier` (machinery.ts:152-175): ×2.5 mud (MUD_WEAR_MULTIPLIER line 136), ×1.6 frozen (line 138), ×1.5 forced (FORCED_WORK_WEAR_MULTIPLIER line 146); cold-season `COLD_WEAR_MULTIPLIER = 2` (line 140) vs in-season 0.5 at the wear caller.
- `machineGrounded` (machinery.ts:578) and `machineWorkRateFactor` (286-293: 1 at condition ≥70, 0.8–0.9 at 40–69, 0 below 40) read persisted condition.
- `isTrafficable`/`soilTrafficabilityReason` and field condition reach `buildObservation` (engine/observe.ts); these are source-verified reads, not runtime probes.

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
