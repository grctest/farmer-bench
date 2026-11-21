# Stage 6 — Machinery

Buying/leasing machines, contractors, automation, capacity, fuel and maintenance —
i.e. whether extra acres get the capacity they need. Design intent lives in
`lat.md/machinery-labor.md#Acquisition and auctions`, `#Contractor capacity`,
`#Machinery wear`, `#Fuel and logistics`, `#Shop, parts and preventive maintenance`,
and `#Capital automation` in `lat.md/scheduler.md`.

## Intended behavior

- Machines can be bought, sold, leased or hired out with auction and financing
  paths (`src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`,
  `#leaseMachineCostCents`; `src/farmbench/engine/machinery.ts#auctionSettlement`).
- Custom work is capacity-bounded and priced with cancellation/reputation effects
  (`src/farmbench/engine/contractor-capacity.ts#bookContractor`,
  `#applyContractorBookings`, `#cancellationPenaltyCents`).
- Wear, breakdown, repair, parts and fuel constrain execution
  (`lat.md/machinery-labor.md#Machinery wear`;
  `src/farmbench/engine/machinery.ts#applyMachineWear`, `#repairMachine`,
  `#fuelBulkDiscountRate`; `src/farmbench/engine/shop.ts`).
- Capacity is derived from the delivered, serviceable fleet
  (`lat.md/scheduler.md#Crew capacity caveat`;
  `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`).

## What works now (verified)

- The full machinery tool surface is exposed and ungated: `get_machinery_status`,
  `buy_machine`, `sell_machine`, `list_machine_auction`, `settle_machine_auction`,
  `repair_machine`, `configure_machine`, `lease_machine`, `hire_contractor`,
  `cancel_contractor_booking`, `refuel`, `buy_automation`, `service_automation`,
  `manage_shop` (`src/farmbench/tools/registry/machinery.ts`, `machinery-auction.ts`,
  `machinery-repair.ts`, `machinery-logistics.ts`, `registry/operations.ts`,
  `registry/shop.ts`).
- `buy_machine` is a real ledger-posted mutation with optional `issueTermLoan`
  financing and a stable value basis
  (`registry/machinery.ts:248-285`; `src/farmbench/engine/machinery.ts#fullConditionValueCents`).
- `lease_machine` posts month-1 rent and schedules 11 `lease_payment` items
  settled by Night `machineryLeaseNight`
  (`registry/machinery.ts:605-617`; `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight`).
- Sell/auction/repair/fuel/shop/automation all mutate real state
  (`registry/machinery.ts:375-451`; `registry/machinery-auction.ts:157-277`;
  `registry/machinery-repair.ts:30-275`; `registry/machinery-logistics.ts:176-395`;
  `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`).
- **FIXED since v1 — machinery NAV exploit (LE-20).** `MachineState` now carries
  `fullConditionValueCents`, set on purchases (`registry/machinery.ts:285`); resale
  and repair quotes scale from that stable basis
  (`src/farmbench/engine/machinery.ts:125-142`), so repairing a low-condition
  machine cannot inflate NAV (`lat.md/machinery-labor.md#Machinery wear`).
- **FIXED since v1 — capacity scales with the fleet (LE-02).** Seed-1
  `get_action_capacity` reported `machines: 10` / `schedulableMachines: 10`
  from `capacityResourcesForState`
  (`src/farmbench/engine/scheduler/capacity.ts:49-69`); a machinery-finance probe
  raised slots 10 → 12 after `buy_machine` + `lease_machine`. Crew derives from
  headcount (`crew: Math.max(base.crew, 1 + employed)`, `:65`). Added kit now
  raises real binding slots instead of being a substitute only.
- **FIXED since v1 — leased-machine lifecycle (LE-15 partial).** `lease_machine`
  now persists `leased: true` and `leaseExpiryYearIndex`/`leaseExpiryDay`
  (`registry/machinery.ts:657,669-670`), so the auction guard on `machine.leased`
  (`registry/machinery-auction.ts:40-46`) is live.

## What is broken or missing now

- **Contractor relief remains unreliable (High, LE-11).** `hire_contractor`
  charges money and appends a work-order-like effect, but real field effects
  exist only for harvest and till. `spray` sets only
  `effectNote = 'spray_applied'` (`src/farmbench/tools/registry/machinery.ts:1040-1041`),
  `plant`/`drill` are `*_recorded` notes (`:1069-1076`), and haul/bale have no
  effect branch — money leaves, no acres worked. The no-`service` legacy path is
  a pure cash sink (`:695-745`).
- **Future contractor bookings never settle (High, LE-11).** A future booking
  writes a `contractor_booking` payable
  (`registry/machinery.ts:916`; `src/farmbench/engine/finance/obligations-night.ts:46`)
  but there is no Night handler that charges it or applies field work when the
  window opens. Two cancellation rates still conflict: 15%
  (`src/farmbench/engine/contractor-capacity.ts:71`) vs 25%
  (`src/farmbench/engine/task-assignments.ts:148`).
- **Dead acquisition helpers (Low, LE-15).** `buyMachine`, `sellMachine`,
  `leaseMachineCostCents`, `contractorHireCents` in
  `src/farmbench/engine/equipment-acquisition.ts:7,26,46,54` remain production
  unwired (their header is `@intentional-unwired`); the tools recompute inline.
- **Leased machines carry a zero value basis (Medium, LE-15).** `lease_machine`
  stores `resaleValueCents: 0` and `fullConditionValueCents: 0`
  (`registry/machinery.ts:624-630`). This avoids the NAV exploit but means a
  leased machine contributes 0 to NAV and a `repair_machine` quote computed from
  that basis would be 0 — inconsistent with a condition-100 asset.
- **Fuel calibration gaps (Medium, LE-15).** `refuel` works, but `orderYardFuel`
  checks the undiscounted price while delivery posts the bulk-discounted cost
  (`src/farmbench/engine/machinery-logistics.ts`); new machines have no fuel until
  first `refuel`; `refuelTank` (`src/farmbench/engine/machinery.ts#refuelTank`)
  is dead.
- **Shop downtime knobs ignored (Low, LE-15).** `openRepairJob` hardcodes
  `partsInStock:true, peakSeason:false, express:false`
  (`src/farmbench/engine/shop.ts:245-251`), so lead times never bite despite the
  documentation, and it prices via `resaleValueCents` rather than
  `fullConditionValueCents`.
- **Automation value is narrow (Low).** Automation assets are real and consumed
  (`src/farmbench/engine/automation.ts#runNightAutomations`), but add no field-work
  slots; for a row-crop expansion only irrigation/grain-dryer controllers matter.

## Exact fixes

1. **LE-11:** implement real spray/plant/drill field effects in `hire_contractor`
   (`registry/machinery.ts:1040-1076`) instead of `effectNote` only; add a Night
   settlement handler for `contractor_booking` in
   `src/farmbench/engine/finance/obligations-night.ts` that charges and applies
   work at the window; call `applyContractorBookings` inside `bookContractor`;
   reconcile 0.15/0.25 to one cancellation rate. Verify: a booked spray reduces
   pest pressure on the target field and is charged at the window.
2. **LE-15:** set a real `fullConditionValueCents` basis on leased machines from
   the catalog list price (or explicitly mark them non-resale and exclude from
   repair quotes); delete or wire the dead `equipment-acquisition.ts` helpers;
   apply bulk discount in `orderYardFuel`; use real downtime knobs and
   `fullConditionValueCents` in `openRepairJob`.
3. Keep `capacityResourcesForState` as the single source for both `get_action_capacity`
   and the scheduler `resources` so added fleet slots stay honest.
