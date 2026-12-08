# Stage 06 - Operation, capacity, buffers and refuel

**Stage question:** Is the clamp the real buffer - does storage capacity gate acceptance, and do condition, service hours and weather scale 2.5 ac/h while a dry tank queues refuel?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Fuel burn against a 5 L reserve; dry tank pauses the order | src/farmbench/engine/machinery.ts#machineFuelBurnL (1458), #fuelBurnAgainstReserve (1399), #FUEL_TANK_RESERVE_L (1298) | source-verified | Confirmed |
| Diesel price is catalog/120 c + 15 c delivery with bulk tiers | src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL (1329), #deliveredFuelPriceCentsPerL (1276) | source-verified | Confirmed |
| Root-store capacity helper exists for cwt lots | src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable (754), #rootOccupancyCwt (253) | source-verified | Confirmed |
| Harvest BIN_FULL preflight only runs for bushel/oilseed lots | src/farmbench/engine/crop-completion-harvest.ts (451-485) | source-verified | Gap (Low after enhancement re-grade) |
| Partial field stops at the stored boundary | src/farmbench/engine/scheduler (acreage cap); work order acres | source-verified | Confirmed |

## Trace

active work order -> hours this tick -> fuelBurnAgainstReserve -> dry/lowReserve sets -> order pause notice -> progress acres -> completion consumes seed/lot. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Fuel reserve, bulk tiers and dry-tank pausing are source-verified.
- A root (cwt) lot has `expectedLotBushels === null`, so the BIN_FULL preflight is skipped and the lot leaves the field unassigned; clamp capacity is enforced later at storage assignment (`findOrCreateRootStructure`), not at harvest (Low after enhancement re-grade, BL3-02).
- A partial field stops at the order acreage boundary; no silent over-run was found.
