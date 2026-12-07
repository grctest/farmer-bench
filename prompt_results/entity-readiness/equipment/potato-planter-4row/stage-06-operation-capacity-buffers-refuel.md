# Stage 06 - Operation, capacity, buffers and refuel

**Stage question:** Is the seed hopper the real buffer - are seed pieces debited at 2200 lb/ac as integers, does no order start without on-hand seed, and does a dry tank queue refuel?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Seed is debited from inventory at completion in integer units | src/farmbench/engine/crop-completion.ts#applyPlantCompletion seed consistency check (781-800) | source-verified | Confirmed |
| Fuel burn against a 5 L reserve; dry tank pauses the order | src/farmbench/engine/machinery.ts#machineFuelBurnL (1458), #fuelBurnAgainstReserve (1399), #FUEL_TANK_RESERVE_L (1298) | source-verified | Confirmed |
| Diesel price is catalog/120 c + 15 c delivery with bulk tiers | src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL (1329), #deliveredFuelPriceCentsPerL (1276) | source-verified | Confirmed |
| Condition and service hours scale progress | src/farmbench/engine/scheduler/index.ts (1030); machinery.ts#machineHoursUntilService (257) | source-verified | Confirmed |
| Partial field stops at the stored boundary | src/farmbench/engine/scheduler (acreage cap); work order acres | source-verified | Confirmed |

## Trace

active work order -> hours this tick -> fuelBurnAgainstReserve -> dry/lowReserve sets -> order pause notice -> progress acres -> completion consumes seed/lot. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Seed consistency is checked against the catalog rate and the order factor; a mismatched unit or population factor throws rather than half-applying.
- Fuel reserve, bulk tiers and dry-tank pausing are source-verified.
- A partial field stops at the order acreage boundary; no silent over-run was found.
