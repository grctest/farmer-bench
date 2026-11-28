# Stage 12: Failure modes and recovery

Entity: `potato_harvester_2row` (Potato harvester (2-row trailed)). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Partial | source-verified |
| Executed | source-only | source-verified |
| Effective | Partial | source-verified |
| Observable/recoverable | Partial | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |

## Complete trace

- Guard codes are source-verified: `IMPLEMENT_INCOMPATIBLE` (machinery.ts:701-794), `CROP_SCOPE_MISMATCH` (machine-capability.ts:392-430, 589-618), `FUEL_RESERVE_INSUFFICIENT`/dry tank (registry-work-order-activation.ts:900+), `BELOW_STONE_CEILING` (registry-work-orders.ts:349-360), `HOE_NON_ROW_CROP`/`WEED_PRESSURE_BELOW_THRESHOLD`/`WEED_TOO_LARGE_FOR_MECHANICAL` (activation.ts:846-899), `LIME_SPREADER_REQUIRED` (registry-work-order-lime.ts:120-155), `OUTSIDE_LIFTING_WINDOW` (registry/machinery.ts:183-218).
- Rejected tool calls return the original state; `assertStateInvariants` runs post-invoke (dispatcher.ts:1513) and at effect/tick boundaries (effects.ts:115, tick.ts:103).
- Retry/un-lay-up/cold-start transitions are state writes behind explicit tools; non-destructiveness is source-verified, not runtime-probed.

## Guard / probe note

No runtime probe was executed; every rejection path here is a source-verified code path, not a demonstrated dispatcher outcome.

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
