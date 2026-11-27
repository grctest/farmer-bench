# Stage 5 — Burn accounting (fuel-logistics farmer)

## Stage verdict

**Partially functional.** Work-order burn draws against the reserve with weight/terrain uplift, pauses dry orders and posts a real ledger cost; the burn price formula diverges from the purchase quote and dry-tank recovery is not alerted.

## Scope

Work-order hours through machine burn, terrain/calibration uplift, `machineWeightFuelUpliftPct`, reserve draw, dry-order pause and ledger cost; machines without `fuelTankL` cannot silently evade the regime; weight uplift has a live caller.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | No burn tool; scheduler Night/pass posts costs | source-verified |
| Provider schema / aliases | n/a | source-verified |
| Dispatcher validation | n/a | source-verified |
| Handler | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:1155-1197` posts fuel + wear | source-verified |
| Engine mutation | `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `#machineWeightFuelUpliftPct`, `#fuelBurnAgainstReserve`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` applies burn and pauses dry orders | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1515` calls `postWorkOrderCosts` | source-verified |
| Persisted state / invariants | Machine tank, work-order progress/pause reason, ledger; `assertStateInvariants` | source-verified |
| Observation | Paused-order alerts name `repair_machine`/`resume_work_order`, not `refuel` | source-verified |
| Ledger / NAV / scoring | `fuel` debit + `cash` credit from `postWorkOrderCosts`; no diesel inventory credit, so purchase and burn use separate posting tracks | source-verified |

## Positive path

A completed work order consumes `burnLitres × deliveredFuelPriceCentsPerL × shockMultiplier` plus wear; a machine at the 5 L reserve pauses and exposes `fuelReserveL` and `litresAboveReserve`.

## Negative / guard path

`deliveredFuelPriceCentsPerL` uses the constant `DIESEL_PRICE_CENTS_PER_L` (120) plus fee and shock, with no catalog base or macro coupling used by `dieselQuoteCentsPerL`; a catalog price change or macro move makes burn and purchase disagree. No observation alert names `refuel` then `activate_work_order` for a dry tank.

## Citations

`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, `src/farmbench/engine/scheduler/index.ts#deliveredFuelPriceCentsPerL`, `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct`, `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `src/farmbench/engine/observe-views.ts`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- F-82-1 — High — unify burn and purchase pricing by having `postWorkOrderCosts` call `dieselQuoteCentsPerL` (or a shared `deliveredFuelPrice` helper) with the same catalog/shock/macro inputs.
- F-82-3 — Medium — add a `machine refuel — tank dry` observation alert naming `refuel` and `activate_work_order`.
