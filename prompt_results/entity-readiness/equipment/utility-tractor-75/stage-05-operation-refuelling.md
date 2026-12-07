# Stage 05 — Operation, capacity, buffers and refuelling

## Stage question

Does the tractor move at 30 kph, burn 7 L/h from a 70 L tank, refuel from the 2,000 L yard tank with a 5 L pickup reserve, apply 120¢/L + 15¢/L delivery with 2% / 5% bulk tiers and the +20¢/L elevator premium, and gate a dry tank with an actionable refuel path?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `refuel` registered once; `get_machinery_status` reports tank |
| Reachable | Pass | source-verified | Yard tank or pump; machine must have an on-board tank |
| Executed | Pass | source-verified | Handler mutates tank, winter grade, yard stock, ledger |
| Effective | Pass | source-verified | Litres and cents change from state-derived quote; no caller price |
| Observable & recoverable | Pass | source-verified | `FUEL_RESERVE_LOW`, `FUEL_EMPTY` with `enablingTool: refuel` |
| Settled & durable | Pass | source-verified | Ledger posts once; tank persisted |
| Repeatable & economical | Pass | source-verified | Bulk tiers re-computable; integer cents/litres |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 70 L tank, 7 L/h, 30 kph | `src/farmbench/catalog/data/equipment.json:12,16,26-27` | source-verified | Confirmed |
| Refuel handler | `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (`:764-...`) | source-verified | Yard/pump sources, grade, integer litre validation |
| Shared diesel quote | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (`:1329-1360`) | source-verified | Catalog base, supply shock, macro coupling; 120¢ fallback |
| Delivery fee and bulk tiers | `src/farmbench/engine/fuel-pricing.ts:15-55` | source-verified | 2% at 500 L, 5% at 1,000 L, +15¢/L delivery |
| Elevator premium | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (`:1295`); `machinery-logistics.ts:863-906` | source-verified | +20¢/L on pump source |
| Yard capacity 2,000 L | `machinery.ts#YARD_TANK_CAPACITY_L` (`:1292`) | source-verified | Confirmed |
| 5 L reserve | `machinery.ts#FUEL_TANK_RESERVE_L` (`:1298`); `#fuelBurnAgainstReserve` (`:1399-1419`) | source-verified | Reserve is a machine pickup floor, not a yard floor |
| Dry tank pause | `machinery-system.ts:514-520, 591-600`; `scheduler/machine-capability.ts:285-299` | source-verified | `FUEL_EMPTY` at activation; order paused when dry mid-pass |
| Low-reserve alert | `machinery.ts#lowFuelReserveObservation` (`:1375-1391`), `FUEL_RESERVE_LOW_ALERT_CODE` | source-verified | Confirmed |
| No caller price | `machinery-logistics.ts:796-804` | source-verified | Quote from catalog/shocks/market, not args |
| Travel speed authority | `machinery.ts#travelSpeedKphFor` (`:790-801`) | source-verified | Catalog 30 kph for this tractor |

## Full trace

- Public tool: `refuel` (`machinery-logistics.ts:764`).
- Schema / registration: `phase: 'M/A/E'`; `litres` must be a positive safe integer; `source` yard|pump; `grade` summer|winter.
- Handler: quote → machine/capacity checks → pump or yard draw → ledger post → tank/winterDiesel update.
- Engine mutation: `fuelTankL`, `fuelCapacityL`, `winterDiesel`; yard diesel inventory on the yard path.
- Scheduler / Night: fuel draw in `createMachinerySystem`; dry and low-reserve sets pause orders.
- Observation: `get_machinery_status.fuelTankL`, `usableFuelL`, `lowFuelReserve`, `winterDiesel`; notices.
- Ledger / NAV: `fuel_expense`/`cash` at the pump, yard delivery priced through `fuelDeliveryCostCents`; diesel inventory asset on the yard path.
- Invariants: tank bounded by capacity; litres/cents safe integers.

## Source-verified specifics and gaps

- The "5 L reserve" is on the machine tank (`FUEL_TANK_RESERVE_L`), not the yard tank; the prompt's phrasing is ambiguous but the mechanic is present.
- The tractor is a 70 L tank: at 7 L/h that is ~9.3 usable hours before reserve, so a long pass can legitimately go dry and pause.
- No runtime probe of the refuel path was performed.
