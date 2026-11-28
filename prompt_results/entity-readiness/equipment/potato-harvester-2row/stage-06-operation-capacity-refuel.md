# Stage 6: Operation, capacity, buffers and refuel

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
| Diesel 120+15, bulk 2%/5%, 5 L reserve | `engine/fuel-pricing.ts:4-43; engine/machinery.ts#machineFuelBurnL (1280), #fuelBurnAgainstReserve (1221)` | source-verified | Pass |
| Implement has no onboard tank | `registry/machinery.ts:1268-1277; equipment.json fuel_capacity_l:null` | source-verified | Partial |

## Complete trace

- Diesel: 120¢/L + 15¢ delivery (fuel-pricing.ts:10,12), bulk 2% at 500 L / 5% at 1000 L (lines 4-7, 15-23), integer litres enforced by `fuelDeliveryCostCents` (31-43).
- `machineFuelBurnL` (machinery.ts:1280-1304) and `fuelBurnAgainstReserve` (1221-1241) enforce the 5 L reserve on the power unit; tankless implement is COMMON-07.
- Partial-field stops and empty-tank queueing are scheduler/activation seams (registry-work-order-activation.ts:900+); source-only here.

## Findings touching this stage

- COMMON-01 [Medium] — A second purchase of the same equipment id is not refused (see `findings-and-fixes.md`).
- COMMON-06 [Medium] — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema (see `findings-and-fixes.md`).
- COMMON-07 [Medium] — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only (see `findings-and-fixes.md`).
- COMMON-08 [Medium] — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one (see `findings-and-fixes.md`).
- COMMON-02 [Low] — Three prompt-cited machinery-system symbols are module-private, not exported (see `findings-and-fixes.md`).
- COMMON-03 [Low] — `configureToolEntries` is a barrel alias, not a second registration (see `findings-and-fixes.md`).
- COMMON-04 [Low] — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` (see `findings-and-fixes.md`).
- COMMON-05 [Low] — Repair downtime is not simply '2 or 4 days' (see `findings-and-fixes.md`).
