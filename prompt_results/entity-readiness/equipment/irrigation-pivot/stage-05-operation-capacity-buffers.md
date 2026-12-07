# Stage 5 - Operation, capacity, buffers and refuelling

## Stage question

Does `refuel` draw from the 2,000 L yard tank with a 5 L reserve; does `dieselQuoteCentsPerL` apply 120 c/L plus 15 c/L delivery with bulk 2% at 500 L and 5% at 1,000 L and elevator +20 c/L; is a depleted buffer gated with an actionable refuel path; and are litres and cents integers with no caller-controlled price?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Yard tank 2,000 L | `src/farmbench/engine/machinery.ts:1292` (`YARD_TANK_CAPACITY_L`) | source-verified | Confirmed |
| 5 L reserve | `src/farmbench/engine/machinery.ts:1298` (`FUEL_TANK_RESERVE_L`) | source-verified | Confirmed |
| Diesel 120 c/L + 15 c/L delivery | `src/farmbench/engine/fuel-pricing.ts:21-23` | source-verified | Confirmed |
| Bulk 2% at 500 L, 5% at 1,000 L | `src/farmbench/engine/fuel-pricing.ts:14-18` | source-verified | Confirmed |
| Elevator pump +20 c/L | `src/farmbench/engine/machinery.ts:1295` | source-verified | Confirmed |
| Quote is catalog/shock/macro driven | `src/farmbench/engine/machinery.ts:1329-1360` (`dieselQuoteCentsPerL`) | source-verified | Confirmed |
| Refuel tool exposed | `src/farmbench/tools/registry/machinery-logistics.ts:764` | source-verified | Confirmed |
| Dry tank pauses the order | `src/farmbench/engine/machinery-system.ts:403-425`, `:511-520` | source-verified | Confirmed |
| Low-reserve alert | `src/farmbench/engine/machinery.ts:1363-1391` (`FUEL_RESERVE_LOW`) | source-verified | Confirmed |

## Full trace

1. **Public tool** - `refuel` (`machinery-logistics.ts:764`).
2. **Schema** - `machineId`, litres.
3. **Handler** - draws from the yard tank and posts the quote.
4. **Engine mutation** - `refuelTank` clamps to capacity; `fuelBurnAgainstReserve` draws work litres.
5. **Scheduler/Night** - fuel draw and dry-tank pause on the operating order.
6. **Observation** - `lowFuelReserveObservation` and the `FUEL_RESERVE_LOW` notice.
7. **Ledger/NAV** - one diesel debit per refuel; work consumption posts `fuelConsumptionPosting`.
8. **Invariants** - fuel litres >= 0 and <= capacity.

## Source-verified specifics and gaps

- The pivot's catalog `fuel_capacity_l` is 100, so it enters the fuel regime at purchase with a 100 L tank.
- A dry tank pauses the order with `enablingTool: 'refuel'` rather than crashing.
- No caller-supplied price is read; the quote comes from the catalog product, supply shocks and macro coupling.
- The pivot is a fixed asset with no travel queue, so only the work-hours burn applies.
