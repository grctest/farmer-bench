# Findings and fixes - The utility tractor (75 hp) (`utility_tractor_75`)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired positive/negative regression scenario. All claims are **source-verified** unless marked otherwise; no runtime probe was performed.

**Counts: Critical 0 - High 4 - Medium 7 - Low 5.**

| ID | Severity | Status | Title |
|---|---|---|---|
| UT-H1 | High | Open | Auction hammer is priced far above NAV and the direct-sale quote |
| UT-H2 | High | Open | One litre of diesel is expensed twice on tank machines |
| UT-H3 | High | Open | Used acquisition mints NAV far below its price |
| UT-H4 | High | Open | `transport_machine` operation has no creator or settlement |
| UT-M1 | Medium | Open | Field-edge switch travel uses the 30 kph road rating, not 8 kph |
| UT-M2 | Medium | Open | 10 km per engine hour makes the 500 km service bind at 50 h |
| UT-M3 | Medium | Open | `configure_machine` provider schema omits handler inputs |
| UT-M4 | Medium | Open | Unregistered configure codes become `HARNESS_ERROR` |
| UT-M5 | Medium | Open | Free `draw_machine_from_layup` dominates paid `unlay_machine` |
| UT-M6 | Medium | Open | Night lay-up is hard-coded automatic and charges unrequested |
| UT-M7 | Medium | Open | Breakdown recovery is manual and low-condition downtime is absent |
| UT-L1 | Low | Open | `lay_up_machine` declares arguments the handler never reads |
| UT-L2 | Low | Open | Failed-sale fee is once per listing, not once per relist |
| UT-L3 | Low | Open | Cold-soak severity uses daily mean temperature, not the night minimum |
| UT-L4 | Low | Open | Machinery invariants do not bound tank, odometer or exposure counters |
| UT-L5 | Low | Open | Yard delivery floors diesel at 120c while burn pricing does not |

## Resolved historical claims (not counted)

- **UT-COLD-CAP (prior Medium, "no annual cold-exposure cap") - resolved in current source.** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` now refuses further loss once `coldExposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (6, exported from `src/farmbench/engine/machinery.ts`), resetting per year. The prompt note that UT-03 remains open is **historical**; current source enforces the cap.
- **"Odometer live only in the realism ruleset" - resolved in current source.** `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional machinery pass in every ruleset.

---

## UT-H1 - Auction hammer is priced far above NAV and the direct-sale quote

**Severity:** High (arguably Critical as a bounded NAV mint)  
**Status:** Open

**Claim.** The same machine has two engine marks that differ by roughly 2.7x. `settle_machine_auction` passes `bookCents = fullConditionValueCents(machine)` into `auctionRealisedGrossCents`, which applies condition, an hours factor `1/(1 + h/4000)`, an age factor and ±10% noise but **no** used-sale haircut. Direct `sell_machine` and the machinery NAV bucket use `realisticResaleValueCents`, which applies condition, a harsher hours/age appraisal and a 25% haircut. Auctioning the opening utility tractor yields about 838,600c net against a 337,500c NAV, so the sale raises NAV by about 501,100c without any production.

**Evidence (source-verified).** Opening unit: full-condition basis 2,769,231c, condition 65, 3,200 h, age 3.
- NAV/direct quote: `2,769,231 × 0.65 = 1,800,000`; `1,800,000 × (1 − 0.6 − 0.15) = 450,000`; `× 0.75 = 337,500`; direct net `337,500 − round(337,500×0.03) − 15,000 = 312,375`.
- Auction hammer: `1,800,000 × 1/(1+0.8) = 1,000,000`; `× 0.88 = 880,000`; net `880,000 − 26,400 − 15,000 = 838,600`.

Symbols: `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`, `#auctionSettlement`, `#realisticResaleValueCents`, `#appraisalResaleCents` (from `transaction-friction.ts`), `#USED_MACHINE_SALE_HAIRCUT_PCT`; `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (sell).

**Fix.** Make one valuation authority feed both outlets: in `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` set `bookCents = machineSaleQuoteCents(machine, state.clock)` (or `machine.resaleValueCents`) and reduce `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` to a documented auction adjustment plus market noise, so it no longer re-applies condition/hours/age to an already-marked basis. Alternatively, if the auction mark is the intended truth, raise the NAV/sale basis to match and delete the duplicate haircut. Either way, publish one number for "what this machine fetches".

**Regression scenarios.**
- Positive: for the opening tractor, `settle_machine_auction` gross lies inside the ±10% noise band of `machineSaleQuoteCents`, and auction net differs from direct-sale net only by the documented commission/transport/noise terms.
- Negative: auctioning a machine must never increase `computeNav(state).total` by more than the noise band; a fresh `sell_machine` and a fresh auction of identical machines on the same day cannot differ by 2.7x.

## UT-H2 - One litre of diesel is expensed twice on tank machines

**Severity:** High  
**Status:** Open

**Claim.** Drawing fuel from the yard into a machine tank posts `fuel_expense` debit / `inventory` credit. Burning that same fuel in a work order posts `fuel` debit / `inventory` credit again (`postWorkOrderCosts` regime branch). The yard lot is decremented only at refuel, so the `inventory` ledger account is credited twice per litre and two expense accounts carry the same litre. The second leg also re-adds the 15c/L delivery fee and computes bulk discounts on the tiny per-order burn, which the yard delivery already priced.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` yard path: `consumeDiesel` removes the lot value, then `postLedgerEntry(... fuel_expense debit / inventory credit ...)` for `consumedValueCents`.
- `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`: when `machine.fuelTankL !== undefined`, `fuelConsumptionPosting(burnLitres, dieselCentsPerL)` posts `fuel` debit / `inventory` credit.
- `src/farmbench/engine/machinery.ts#fuelConsumptionPosting` prices at `deliveredFuelPriceCentsPerL` (live quote + 15c/L delivery, bulk tier).
- `tests/unit/engine/p1-fuel-refuel.test.ts` asserts the refuel leg posts `fuel_expense`; `tests/unit/entity-readiness/equipment-combine-class7.test.ts` (CC7-004) asserts the burn leg credits `inventory`; no test reconciles the two together. (Committed-artifact evidence.)

**Fix.** Pick one expense event. Recommended: keep refuel as the acquisition move by debiting an on-board fuel asset (or `equipment`) instead of `fuel_expense`, and keep `postWorkOrderCosts` as the sole `fuel` expense that credits that asset. If the refuel expense is intended to be final, delete the `inventory` credit in `postWorkOrderCosts` for machines whose tank already settled the cost. Implement in `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` together with `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (and `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` if a new asset account is added).

**Regression scenarios.**
- Positive: refuel 50 L from the yard, burn 50 L in work orders, then assert total fuel expense equals exactly the yard book value once (or the delivered quote once), the `inventory` ledger equals the sum of remaining diesel lot values, and no account balance went negative.
- Negative: a test that refuels and burns the same litres must fail if both `fuel_expense` and `fuel` debits appear for the same litre, and the `inventory` ledger must not drop below the physical lot sum.

## UT-H3 - Used acquisition mints NAV far below its price

**Severity:** High (prior report ranked it Medium; current arithmetic supports High)  
**Status:** Open (prior id UT-USED-NAV)

**Claim.** A used `utility_tractor_75` costs 1,470,000c but is minted at condition 58 with 2,000 engine hours and a full-condition basis stamped from the **new** price (2,800,000c). Its NAV is `2,800,000 × 0.58 × (1 − 0.4 − 0.1) × 0.75 = 609,000c`, an immediate 861,000c (58.6%) NAV loss. The used price is 52.5% of new, while the engine's appraisal of a 58%-condition, 2,000-hour unit is 21.75% of new. Buying new is NAV-neutral at purchase (2,800,000c asset for 2,800,000c cash) and leasing costs 756,000c; the used option is the worst of the three on NAV.

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (buy entry): `fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents`; `condition: used ? USED_MACHINE_CONDITION : 100`; `engineHours: used ? 2000 : 0`; `resaleValueCents: used ? realisticResaleValueCents({...}, USED_MACHINE_CONDITION, state.clock) : costCents`. `src/farmbench/engine/machinery.ts#realisticResaleValueCents` → `appraisalResaleCents` with `wear = min(0.6, hours/5000) = 0.4`, `aging = min(0.4, years×0.05) = 0.1`, `haircut = 0.25`.

**Fix.** Reconcile the used-market price with the engine's used valuation. In `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (used branch), stamp the full-condition basis from the used price's implied basis (`round(usedPrice × 100 / USED_MACHINE_CONDITION)`) rather than the new price, and/or derive `used_price_cents` in `src/farmbench/catalog/data/equipment.json` from `appraisalResaleCents` plus a published dealer margin so the listing price and the engine's mark share one basis. If the 52.5% used price is intentional, add a published dealer-margin/NAV disclosure and stop marking the unit with both the hours appraisal and the 25% haircut.

**Regression scenarios.**
- Positive: a used purchase's immediate NAV is within a published dealer margin of the price paid (for example ≥ 70%), and new-versus-used NAV comparison shows only the intended used discount with one condition factor and one haircut.
- Negative: buying used and selling immediately must not realise less than the published condition/hours basis by more than the documented fees; the NAV delta must equal (sale quote − price paid) exactly once, with no second haircut.

## UT-H4 - `transport_machine` operation has no creator or settlement

**Severity:** High  
**Status:** Open

**Claim.** `transport_machine` is advertised as the utility tractor's only catalog capability and is listed in `EQUIPMENT_OPERATIONS` and `WORK_ORDER_OPERATIONS`, but no tool creates a transport order with a destination or effect, and no completion handler consumes it. `start_work_order { operation: 'transport_machine', fieldId }` can still create one; the tractor can bind it; it burns fuel and accrues wear, consumes a truck slot, and settles nothing. The capability's only live meaning is the "generic power unit" fallback in `resumableMachineFor`.

**Evidence (source-verified).** `src/farmbench/catalog/data/equipment.json` (`"capabilities": ["transport_machine"]` on the tractor); `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`; `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (`start_work_order` calls `createOperationWorkOrder` with the caller operation); `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` has no transport branch; `src/farmbench/engine/scheduler/capacity.ts#TRUCK_OPERATIONS` includes `transport_machine`; grep for `case 'transport_machine'`/`'transport_machine':` in `src/farmbench/engine` returns nothing.

**Fix.** Choose one: (a) implement a real machine-move operation (destination field/structure, distance from `travelSpeedKphFor`, one tank draw and one completion effect that clears/sets `installedFieldId` or moves the machine), registered as its own tool; or (b) remove `transport_machine` from `WORK_ORDER_OPERATIONS` in `src/farmbench/engine/scheduler/work-orders.ts` and reject it in `start_work_order` (`src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`), keeping the catalog capability only as the power-unit tag documented in `resumableMachineFor`. Also stop counting a tractor-bound transport order as a truck slot in `src/farmbench/engine/scheduler/index.ts` dispatch.

**Regression scenarios.**
- Positive: a transport order moves a machine from field A to field B once, charges the catalog-derived distance and one tank draw, and leaves the machine usable at B; or, under (b), `start_work_order { operation: 'transport_machine' }` is refused with a specific code naming the supported alternative.
- Negative: a transport order cannot complete as a no-op that consumes fuel, wear or a truck slot without moving anything, and replaying it cannot move the machine twice.

## UT-M1 - Field-edge switch travel uses the 30 kph road rating, not 8 kph

**Severity:** Medium (prior id UT-SPEED-SCOPE, ranked Low)  
**Status:** Open (F-EQ-03/UT-04)

**Claim.** `travelSpeedKphFor` returns the catalog `working_speed_kph` (30 for this tractor) and both switch-cost call sites use it, so a 0.5 h attach switch books 15 km and a 1 h header switch 30 km instead of the published 8 kph yard basis (4 km and 8 km). `SWITCH_TRAVEL_KMH` is only a fallback.

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#travelSpeedKphFor`, `#SWITCH_TRAVEL_KMH` (8), `#ATTACH_SWITCH_HOURS` (0.5), `#HEADER_SWITCH_HOURS` (1); `src/farmbench/tools/registry/machinery-configure.ts` line 360; `src/farmbench/tools/registry-work-order-activation.ts` line 1475.

**Fix.** In `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` and `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding`, pass the published switch speed (`SWITCH_TRAVEL_KMH`) for field-edge switching, or add a dedicated `switchTravelSpeedKphFor` in `src/farmbench/engine/machinery.ts` that prefers the yard speed. Keep `travelSpeedKphFor` for actual road moves.

**Regression scenarios.**
- Positive: a 0.5 h attach switch on `utility_tractor_75` charges 4 km; a 1 h header switch charges 8 km; the result reports the speed basis.
- Negative: two machines with different catalog road speeds but the same implement must produce identical switch distance (the switch is yard work, not road travel).

## UT-M2 - 10 km per engine hour makes the 500 km service bind at 50 h

**Severity:** Medium  
**Status:** Open

**Claim.** `applyMachineOdometer` adds `hours × MACHINE_ODOMETER_KM_PER_HOUR` = 10 km per engine hour for every worked machine, so `MACHINE_SERVICE_DISTANCE_KM` 500 is reached after 50 engine hours. The advertised "100 engine-hours or 500 km" service interval is therefore effectively 50 hours, doubling service frequency and its cash cost (which at the opening unit's condition is about 630,000c per service).

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#MACHINE_ODOMETER_KM_PER_HOUR` (10), `#MACHINE_SERVICE_DISTANCE_KM` (500), `#machineServiceOverdue`; `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` (runs every phase) and `#runScheduledMaintenance` (services when `machineServiceOverdue`).

**Fix.** Calibrate the odometer to actual field speed (the implement-governed speed from `planOperation`, roughly 3-6 km/h) or make the distance interval 5,000 km if 10 km/h is intended, in `src/farmbench/engine/machinery.ts#MACHINE_ODOMETER_KM_PER_HOUR` / `#MACHINE_SERVICE_DISTANCE_KM` and `#accumulateMachineOdometerKm`. The hour and distance clocks should be two independent intervals, not a hidden 2x on one.

**Regression scenarios.**
- Positive: 100 engine hours of field work reaches the hour interval before the distance interval, and a road-only machine reaches the distance interval on real kilometres.
- Negative: a machine that never exceeds 30 km/h in the field cannot cross 500 km before 100 engine hours.

## UT-M3 - `configure_machine` provider schema omits handler inputs

**Severity:** Medium  
**Status:** Open

**Claim.** The generated provider schema for `configure_machine` (from `TOOL_ARG_KEYS_BY_NAME`) does not admit `subTask`, `actualLoadT`, `misuseOverride`, `applicationRateMmPerHour`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm` or `sieveOpeningMm`, although the handler reads them. A schema-constrained native tool caller cannot express a loader sub-task, an overload check, a rate stamp or combine settings; the dispatch validation schema is broader, so a model that guesses the keys may pass and a model that obeys the schema cannot.

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry.invoke` reads each key; `src/farmbench/tools/input-schema-fallbacks.json` `.tools.configure_machine` does not list them; `src/farmbench/tools/registry.ts#fallbackInputSchema` builds the provider schema from that table.

**Fix.** Add the handler keys to the configure entry in `src/farmbench/tools/input-schema-fallbacks.json` (or to `DEALER_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`), with types in `toolArgSchema`, and keep `tests/unit/tool-schema-parity.test.ts` green (do not run it here).

**Regression scenarios.**
- Positive: a native call with `subTask`, `actualLoadT` and `cylinderConcaveMm` validates and reaches the handler; the schema advertises every handler-read key.
- Negative: a key the handler does not read must not be advertised; an out-of-band combine setting must still be refused by the handler bounds.

## UT-M4 - Unregistered configure codes become `HARNESS_ERROR`

**Severity:** Medium (potentially attempt-failing)  
**Status:** Open

**Claim.** `checkMachineConfigure` can return `WRONG_ATTACHMENT` or `LOADER_OVERLOAD` (from `constructAttachmentGate`), and both `configure_machine` and `activate_work_order` forward `check.code` as the tool result. Neither code is registered in `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES`, so `invokeToolCore` treats the result as an unregistered code, records a harness error and returns `HARNESS_ERROR` for a normal agent-correctable mistake.

**Evidence (source-verified).** `src/farmbench/engine/application-constraints.ts#WRONG_ATTACHMENT_CODE`, `#LOADER_OVERLOAD_CODE`; `src/farmbench/engine/machinery.ts#checkMachineConfigure` (returns `loaderGate.code`); `src/farmbench/tools/registry/machinery-configure.ts` (`code: check.code`); `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding` (`code: check.code`); `src/farmbench/tools/tool-codes.ts` has no such entries; `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`isKnownToolCode` → `HARNESS_ERROR`).

**Fix.** Register `WRONG_ATTACHMENT` and `LOADER_OVERLOAD` in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` and `#DOMAIN_REJECTION_CODES` (or map them to `IMPLEMENT_INCOMPATIBLE` in `checkMachineConfigure`), and keep the `ConfigureCode` union in sync.

**Regression scenarios.**
- Positive: configuring a loader with a bucket on a grading-blade sub-task returns `WRONG_ATTACHMENT` as a domain rejection with an enabling tool, and the session records no harness error.
- Negative: a truly unregistered code must still be caught by `requireToolResultCode`/`isKnownToolCode`; the fix must not turn every unknown code into a domain rejection.

## UT-M5 - Free `draw_machine_from_layup` dominates paid `unlay_machine`

**Severity:** Medium  
**Status:** Open

**Claim.** `unlay_machine` charges `MACHINE_LAY_UP_COST_CENTS` (8,500c) to clear the lay-up stamps, while `draw_machine_from_layup` clears the same stamps for free. The two tools are otherwise identical in effect (both remove `laidUp`, year stamps, shed id and sprayer storage). An agent that finds `unlay_machine` first pays 8,500c for nothing.

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery-logistics.ts#unLayUpToolEntry` (posts repairs/cash 8,500) and `#drawMachineFromLayupToolEntry` (no ledger posting, same destructuring).

**Fix.** Give the two tools distinct, published purposes or collapse them: for example keep `unlay_machine` as the only paid seasonal reversal and remove `draw_machine_from_layup`, or make the free draw only legal for a machine that was auto-laid-up (stamp a provenance field) in `src/farmbench/tools/registry/machinery-logistics.ts#drawMachineFromLayupToolEntry` and `#unLayUpToolEntry`.

**Regression scenarios.**
- Positive: a machine can leave lay-up exactly once at one documented price, and the result states which tool path applied.
- Negative: the same machine cannot be drawn out free and then unlaid again for a second charge, and an auto-laid-up machine cannot cost 8,500c while an identical manually laid-up one is free.

## UT-M6 - Night lay-up is hard-coded automatic and charges unrequested

**Severity:** Medium  
**Status:** Open

**Claim.** `applyMachineLayUp` sets `automatic = true`, so the `layUpRequested` branch (and its `NOT_REQUESTED` notice) is unreachable. Every idle, serviceable machine is laid up and charged 8,500c in the freeze season without an agent request, and becomes unavailable for winter work until manually drawn out. The docs' statement that the tool "sets `layUpRequested` and lays machines up via the shared night pass" is stale.

**Evidence (source-verified).** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`const automatic = true;`); `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` posts immediately and never sets `layUpRequested`.

**Fix.** In `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, honour an explicit request (`automatic = false` unless a run-config opt-in enables automatic storage), or add a documented `autoLayUp` flag and publish the 8,500c charge in the observation/deadline wall before it posts. Keep the tool path as the requested path.

**Regression scenarios.**
- Positive: with no lay-up request, no machine is laid up or charged at Night; with a request, exactly that machine is stored once for 8,500c.
- Negative: a frozen Night cannot silently charge storage on a machine the agent needs for winter hauling, and cannot double-charge a machine already laid up.

## UT-M7 - Breakdown recovery is manual and low-condition downtime is absent

**Severity:** Medium  
**Status:** Open

**Claim.** The prompt's "readiness in 2 days (5 if condition < 20)" is not implemented: `repairDowntimeDays` picks the base from `conditionGain` (`<=20 → 2`, else 4), never from the machine's condition. The breakdown path also stores no `repairResumeWorkOrderIds` and the carry-over state machine never auto-resumes an operator pause, so the paused order stays paused after downtime until the agent acts. The grounded notice recommends `schedule_maintenance`, which refuses with `SERVICE_NOT_DUE` unless the service interval is actually crossed.

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#repairDowntimeDays`; `src/farmbench/engine/machinery-system.ts` breakdown branch (sets `readyTick` but no resume list) and `#completeReadyRepairs` (resumes only persisted ids); `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (operator pauses are never auto-resumed); `src/farmbench/tools/registry/machinery.ts#schedule_maintenance` (`SERVICE_NOT_DUE`).

**Fix.** In `src/farmbench/engine/machinery.ts#repairDowntimeDays` add the published low-condition penalty (for example `condition < 20 → +3 days`), and in the machinery-system breakdown branch persist the paused order ids through `pausedWorkOrderIdsForMachine` so `completeReadyRepairs` can resume them. Change the grounded notice's hint to `repair_machine` (or keep `schedule_maintenance` only when `machineServiceOverdue`).

**Regression scenarios.**
- Positive: a breakdown at condition 10 takes 5 days and the bound order resumes automatically after the repair delay when the operator is still available.
- Negative: a breakdown with a missing resume record must not resume an order that was paused for weather or by the operator for another reason; a healthy machine's repair must stay 2 days.

## UT-L1 - `lay_up_machine` declares arguments the handler never reads

**Severity:** Low  
**Status:** Open

**Claim.** The hand-written `lay_up_machine` schema advertises `fuelLitres` (never read or echoed) and `daysUntilFreeze` (read only in the `dry_run` payload). The ignored-argument policy says every declared argument is honoured, echoed or rejected; `fuelLitres` is silently ignored because the recorded key table treats it as part of the handler surface.

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry.inputSchema`; the handler reads only machine/structure ids and `dry_run`; `src/farmbench/tools/input-schema-fallbacks.json` records both keys for `lay_up_machine`.

**Fix.** Remove `fuelLitres` (and `daysUntilFreeze` outside the dry-run preview) from the schema in `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry.inputSchema`, or echo them in `data`/`ignoredArgs`; update the recorded key table.

**Regression scenarios.**
- Positive: every key the schema advertises is either read or returned in the result.
- Negative: passing `fuelLitres` must not silently do nothing without an `ignoredArgs` echo.

## UT-L2 - Failed-sale fee is once per listing, not once per relist

**Severity:** Low  
**Status:** Open

**Claim.** The documented 7,500c relist fee is charged at the failed settlement (stamped `relistCostCents`) and `relist_machine_auction` charges nothing, so a second failed relist is free. The prompt's "charge 7500c to relist" is not literally implemented.

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` (`feeAlreadyPaid = (listing.relistCostCents ?? 0) > 0`); `#relist_machine_auction` (`relistFeeCents: 0`).

**Fix.** Decide one policy and publish it: either charge `AUCTION_RELIST_COST_CENTS` inside `relist_machine_auction` (and stop charging it at the failed settlement), or keep the current once-per-listing fee and update the prompt/tool description. Implement in `src/farmbench/tools/registry/machinery-auction.ts#relist_machine_auction`.

**Regression scenarios.**
- Positive: each relist posts exactly one documented fee, or the once-per-listing policy is stated in the tool description and result.
- Negative: a relist cannot both charge again and reuse the failed-sale stamp to charge twice in one settlement.

## UT-L3 - Cold-soak severity uses daily mean temperature, not the night minimum

**Severity:** Low  
**Status:** Open

**Claim.** `applyMachineColdExposure` passes `(tMinC + tMaxC)/2` into `machineColdExposureLossPct` and `isFreezingSeason`. Overnight cold soak is a minimum-temperature phenomenon; a day with −10 °C night and +5 °C afternoon has a −2.5 °C mean, understating severity (0.25 vs 1 at the clamp).

**Evidence (source-verified).** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`temperatureC = (weather.tMinC + weather.tMaxC) / 2`); `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`.

**Fix.** Use `weather.tMinC` for the exposure charge in `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (keep the mean only for the gelling notice if desired).

**Regression scenarios.**
- Positive: a frost night with a warm afternoon charges the same cold loss as a uniformly cold day with the same minimum.
- Negative: a warm night with a cold afternoon (unrealistic but possible in the generator) cannot charge more than the minimum warrants.

## UT-L4 - Machinery invariants do not bound tank, odometer or exposure counters

**Severity:** Low  
**Status:** Open

**Claim.** `assertConditions` checks condition 0..100 and maintenance-clock sanity, and the hub checks unique ids and money, but no invariant checks `fuelTankL ≤ fuelCapacityL`, non-negative finite `engineHours`/`odometerKm`, or `coldExposureCount` bounded by the annual cap. A corrupt persisted machine could pass the gate and then mis-settle.

**Evidence (source-verified).** `src/farmbench/engine/state/invariants-extra.ts#assertConditions`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` machinery checks (ids, resale/purchase, lay-up structure, installed field).

**Fix.** Extend `src/farmbench/engine/state/invariants-extra.ts#assertConditions` with bounded machine-physics checks (`0 ≤ fuelTankL ≤ fuelCapacityL`, finite non-negative engine hours/odometer, `0 ≤ coldExposureCount ≤ MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `0 ≤ condition ≤ 100` already present).

**Regression scenarios.**
- Positive: a valid machine with a full 70 L tank and 6 exposure nights passes; an empty tank passes.
- Negative: a tank above capacity, a negative engine-hour clock, or a seventh exposure night in one year fails with a machinery-specific `TypeError`.

## UT-L5 - Yard delivery floors diesel at 120c while burn pricing does not

**Severity:** Low  
**Status:** Open

**Claim.** `fuelDeliveryCostCents` uses `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` so a macro/shock quote below 120c is ignored for yard deliveries, while `deliveredFuelPriceCentsPerL` (burn pricing) uses the live quote directly. The same litre has two prices in a cheap-diesel market.

**Evidence (source-verified).** `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`; `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL`.

**Fix.** Drop the floor (or apply it in both authorities) in `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`, and document the fallback as a default rather than a floor.

**Regression scenarios.**
- Positive: with a 100c live quote, delivery and burn both price at 100c (+ fee/tier where applicable).
- Negative: a caller cannot pass a negative or zero diesel price; the 120c fallback still applies when no quote is supplied.
