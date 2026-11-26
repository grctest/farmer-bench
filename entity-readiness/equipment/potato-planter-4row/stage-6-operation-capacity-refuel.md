# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict:** **Partially functional**. Seed inventory gating, fuel pricing/reserve, dry-tank pause, weather/condition-scaled burn and partial-field coverage are source-verified. Capacity is caller-controlled rather than catalog-derived (PP4-03), `litres` is hidden from the exported refuel schema (PP4-04), fractional `seedUnits` are accepted and seed is consumed for queued orders (PP4-10), and cold exposure is covered in stage 9.

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Executed — seed debited 2,200 lb/ac × acres, no start without on-hand seed | `registry-work-order-planting.ts:591-654,1034-1058`; `input-market.ts:1232-1341` | source-verified | PARTIAL — queue consumes (PP4-10) |
| Executed — integer quantities enforced | `registry-work-order-planting.ts:596`; `input-market.ts:1241-1252` | source-verified | **FAIL — PP4-10** |
| Effective — diesel 120¢/L + 15¢ delivery, bulk 2%/5%, 5 L reserve | `engine/fuel-pricing.ts`; `machinery-logistics.ts:214-225,358`; `machinery.ts:819,912-937` | source-verified | PASS |
| Effective — condition/service/weather scale 3 ac/h rate | `scheduler/index.ts:598-602`; `machinery.ts:95-140,214-221`; `physics.ts:66-98` | source-verified | PARTIAL — base rate caller-controlled (PP4-03) |
| Executed — partial field stops at stored boundary | `work-orders.ts:847,863`; `zone-commit.ts#zoneFactor`; `scheduler/index.ts:621-665` | source-verified | PASS |
| Executed — empty hopper/tank queues refill rather than silently completing | `machinery-system.ts:253-288` (fuel); seed gate `input-market.ts:1254-1266` | source-verified | PARTIAL (seed queue issue) |
| Exposed — refuel schema admits `litres` | `machinery-logistics.ts:182-198`; `input-schema-fallbacks.ts` (no `litres`) | source-verified | **FAIL — PP4-04** |

## Full trace

- **Public tool / action + exact schema.** `refuel` action `refuel`, phase M/A/E (`machinery-logistics.ts:182-198`), reads `machineId`, `litres`, `source`, `grade`; `litres` missing from the generated schema (PP4-04). `plant_field` supplies `seedUnits`/`seedLotId`; schema includes these via `REQUIRED_TOOL_ARGS.plant_field` (`tools/registry.ts:262-266`).
- **Registration / availability predicate.** `refuelToolEntry` spread via `machinery.ts:841`; no special availability gate. `plant_field` requires catalog crop support (`:411-445`) and passes trafficability/frost/cold gates (`:532-534,930-1003`).
- **Handler.** `refuel` derives `dieselCentsPerL` from catalog product + supply shocks/market (`machinery-logistics.ts:214-225`), rejects non-integer/non-positive `litres` (`:194-197`), validates `source`/`grade` (`:198-213`), fills tank (`:240-260`), posts cash for pump (`:261-335`) or draws the yard tank FIFO and schedules next-morning delivery with bulk discount (`:336-400`); `winterDiesel` stamped on winter grade (`:303`). `createPlantingWorkOrder` computes `populationFactor = min(1, seedUnits/(seedRate.quantity×acres))` (`:643-644`), gates on-hand seed (`:1046-1058`), posts seed expense (`:1069-1081`).
- **Engine mutation.** `refuelTank` caps at capacity (`machinery.ts:317-324`); `machineFuelBurnL` computes burn with calibration + terrain uplift (`machinery.ts:971-994`); `fuelBurnAgainstReserve` enforces the 5 L floor (`machinery.ts:819,912-937`); `applyMachineWear` persists hours and condition (`machinery.ts:175-198`). Work orders advance acres as `hours × areaRateAcH` (`work-orders.ts:847,863`); zone commits scale effects by `zoneFactor` (`scheduler/zone-commit.ts`).
- **Scheduler / Night caller.** Night `createMachinerySystem.run` draws fuel for active orders, pauses dry tanks with `pauseWorkOrder(order,'operator','machine refuel — tank dry',...)` (`machinery-system.ts:253-288`), notices low reserve (`:300`), and runs `deliverDueFuel` (`:154`). Scheduler dispatches queued orders when a machine/operator slot frees (`scheduler/index.ts:712-780`).
- **Persisted state + invariants.** Machine `fuelTankL`/`fuelCapacityL`/`winterDiesel` and inventory lots persisted; seed consumption recorded once per work order in `extendedSystems.inputMarketSeedConsumption.workOrderIds` (`input-market.ts:1295-1337`); invariants keep cash = ledger and lots non-negative (`invariants.ts:699-700,855-963`).
- **Observation / alert.** `get_machinery_status` exposes `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `setupHint` (`machinery.ts:260-275`); `FUEL_RESERVE_LOW` alert and cold-start alert name `refuel` (`observe-alerts.ts:589,927`); `pendingInputs` in observation lists undelivered orders (`lat.md/tools.md:19-24`).
- **Ledger / NAV settlement.** Fuel posts `fuel_expense`/`cash` (pump `:274-290`) or yard inventory draw + delivery cost (`:358-400`); seed expense posts `seed`/`cash` or `seed`/`inventory` (`registry-work-order-planting.ts:342-380`); machinery NAV follows resale (`scoring.ts:461-462`). Caller-controlled rate changes how many acres these costs are spread over (PP4-03).

Linked findings: PP4-03, PP4-04, PP4-10.
