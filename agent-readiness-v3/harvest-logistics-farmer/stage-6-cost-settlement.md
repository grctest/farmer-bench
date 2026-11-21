# Stage 6 — Cost settlement

Do fuel burn, wear, and crew bookings post to the ledger without breaking the scheduler?

## Intended behavior

`lat.md/machinery-labor.md#Machinery wear` and `#Fuel and logistics` say `applyMachineWear` and `machineFuelBurnL` drive real condition and burn. `lat.md/scheduler.md#Scheduling loop` says `createSchedulerSystem` "posts fuel and wear ledger costs" and gates crop completion. `lat.md/crop-operations.md#Harvest logistics` says the logistics seam records crew bookings; the prompt asks that fuel, wear and crew bookings settle without breaking the scheduler.

## What works now

- Crew bookings settle real cash: `bookCustomCrew` posts a balanced `contractor_expense` debit / `cash` credit and recomputes `finance.cashCents` from the ledger cash balance (`src/farmbench/engine/harvest-logistics.ts:138-171`). Probe: 90,000¢ moved for a 2-day booking; the ledger `cash` account credit matched `finance.cashCents` after two bookings.
- The 25% contractor cancellation posts real cash: `cancel_contractor_booking` debits `contractor_expense`, credits `cash`, and removes the scheduled item (`src/farmbench/tools/registry/machinery.ts:1367-1395`).
- Fuel and wear are posted by the scheduler through a dedicated helper (`src/farmbench/engine/scheduler/index.ts:929-956`): `fuelCents = max(1, round(fuelLitres * 100))`, `wearCents = round(wearHours * 100)`, posted to `fuel` and `repairs`/wear accounts. The helper is called per progressed work order with `fuelLitres = hours * 12 * tillageFactor` and `wear = hours * tillageFactor` (`...index.ts:1148-1155`), and `applyMachineWear` updates condition (`:1169`).
- `machineFuelBurnL` and `applyMachineWear` are implemented with bounded numeric guards (`src/farmbench/engine/machinery.ts:621-639`, `:47`). The `hire_contractor` immediate-till path was independently observed in the related audit to post 4,800¢ fuel and 8 wear hours and move a machine from 65 to 64.6 condition.
- A coordinated 365-day run advanced all 365 days with no scheduler/tick exception (probe 4), provided the two crashing inputs below were avoided.

## What is broken or missing now

- **Two logistics inputs pass the dispatcher but crash the next scheduler tick.** With `cartCapacityBu: 0` or `startDay: 400`, `invokeTool` returned `OK`, but the following `advance_one_day` ran `runTick` → `runScheduler` → `assertStateInvariants` → `assertHarvestLogisticsState` and threw an uncaught `TypeError` (`src/farmbench/engine/state/invariants-extra.ts:813-836`). Because these values are reachable from a native tool caller (the fallback schema types them as generic numbers), a normal agent can end its run this way. This is the single most important settlement defect (HL-1/HL-2).
- **Crew booking cost is flat and disconnected from the priced contractor market.** It posts 45,000¢/day regardless of the seeded rate curve, remaining capacity, or the agent's reputation (`src/farmbench/engine/harvest-logistics.ts:13`, `:134`). It is a cash sink, not a settlement of harvest work: no work order is created and no fuel/wear is posted for the "crew".
- **The booking holds no work-order linkage**, so the scheduler never settles the promised harvest, and the bookings array is never consumed by any night pass other than the alert reader. There is no `applyContractorBookings` call in the logistics path, so the crew does not draw down the contractor pool.
- Cancellation of a `manage_harvest` crew is impossible (no action), so the 25% penalty edge of the settlement loop cannot be exercised for this tool (see stage 3).

## Exact fixes

1. Validate at the tool/engine boundary before persisting: in `assignGrainCart` require `cartCapacityBu >= 1`, and in `bookCustomCrew` require integer `startDay` in `1..365` and integer `days >= 1`. Mirror the exact conditions in `assertHarvestLogisticsState` so a value accepted by one is never rejected by the other. Add unit tests that call the dispatcher with `cartCapacityBu: 0` and `startDay: 400` and assert rejection plus a clean subsequent `advance_one_day`.
2. Have `bookCustomCrew` call `contractorWeekQuote`/`bookContractor` for `combine_harvest` so the posted cost equals the quoted rate × crew-days and the booking draws down the pool; store `cancellationPenaltyCents` on the record for the cancel path.
3. Link a booked crew to a harvest work order (or to an existing scheduled `contractor_booking`) so the scheduler settles fuel/wear and crop completion exactly as it does for `hire_contractor`; otherwise stop describing the booking as a crew that performs harvest work.
