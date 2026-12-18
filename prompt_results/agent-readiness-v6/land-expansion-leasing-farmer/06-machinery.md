# Stage 6 — Machinery

**Verdict: Partially functional.**

The machinery surface is the broadest in the run and every named verb is
registered: purchase, used purchase, financing through dealer credit, lease,
contractor booking, lay-up, automation purchase/service/status, power outage
and generator refuel. Capacity is genuinely derived from the fleet and crew
(`capacityResourcesForState`), so extra acres do not conjure machine or crew
slots. The defects are bookkeeping and timing: only machinery purchases feed
the lender capex covenant (LAND-04), and a leased machine starts paying before
it is delivered (LAND-12).

## Evidence matrix

| Public tool / action | Registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `get_contractor_market` | `src/farmbench/tools/registry/machinery.ts` order 71.9, domain `machinery`, phase `*` | phase + agent-admitted | `machineryToolEntries`; `contractorWeekQuote` | none | none | reads seeded pool, booked share, remaining capacity | weekly quote, capacity, rate | no posting | source-verified |
| `buy_machine` (`action: buy`) | same file order 44 | phase | `machineryToolEntries`; `machineTierAllowedFor`, `equipmentDealerQuote`, `duplicateEquipmentAcquisition`, `equipmentOrderKey`, `parseAcquisitionOptions` | appends a `MachineState`; optional `equipment_loan` term loan | `accrueTermLoanInterest`; `createMachinerySystem` wear | unique machine id from persisted issued set; duplicate equipment refused; lead time must clear the horizon | returns machine, purchase price, used flag, lead, queue, financing, ignored caller `machineId` | `equipment` debit / `cash` credit; dealer financing issues a term loan; `withCovenantCapex` records the cost | source-verified |
| `lease_machine` (`action: lease`) | same file order 68 | phase | `machineryToolEntries`; `leaseMachineCostCents`, `parseAcquisitionOptions` | appends a leased `MachineState` and 11 `lease_payment` items; charges month 1 | `machineryLeaseNight` posts due payments and repossesses at expiry | lease expiry stamps; leased machines are barred from auction | returns monthly/total lease, expiry, lead | `rent` debit / `cash` credit now and monthly | source-verified |
| `hire_contractor` | `src/farmbench/tools/registry/machinery/hire-contractor.ts` order 72 | phase; hidden when `externalLaborAllowed` is false | `hireContractorToolEntry`; `bookContractor` | reserves crew days and posts the booking | `settleDueContractorBookings` | pool capped by physical crew-days; offered rate cannot create crews | returns quote/booking and `CONTRACTOR_UNAVAILABLE` with next week | contractor expense | source-verified |
| `lay_up_machine` | `src/farmbench/tools/registry/machinery-logistics.ts` order 72.8 | phase | `machineryLogisticsToolEntries` | sets `layUpRequested`; the Night pass lays up | `createMachinerySystem` | lay-up spans the crop-year boundary; machine shed binding | lay-up window notices | storage/wear effects | source-verified registration only |
| `buy_automation` / `service_automation` / `get_automation_status` | `src/farmbench/tools/registry/operations.ts` orders 76/77/78 | phase | `operationsToolEntries`; `buyAutomationAsset`, `serviceAutomationAsset` | appends/repairs an automation asset; posts capital | `runNightAutomations`; `chargeAutomationAnnualMaintenance` | enterprise-scoped, duplicate refused, condition bounded | status publishes condition, power, paused assets | automation capital / cash; NAV bucket | source-verified |
| `report_grid_outage` / `get_power_status` | `operations.ts` orders 79/80 | phase | `operationsToolEntries`; `reportGridOutage`, `powerAvailable` | opens a bounded outage | `advancePowerNight` burns generator fuel | power seam bounds | outage rows, generator reserve hours, paused automation | no posting until fuel/refuel | source-verified |
| `refuel_generator` | `src/farmbench/tools/registry/infrastructure.ts` order 59.99 | phase | `infrastructureToolEntries`; `fuelDeliveryCostCents`, `applyPowerAvailabilityBucket` | raises generator reserve | none | requires an installed automatic-transfer generator | returns cost and reserve | `fuel_expense` debit / `cash` credit | source-verified |

## Capacity trace

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives
crew as `1 + employed hands`, machines from the delivered, serviceable fleet
(excluding yard-only `construct` implements when a catalog is supplied), and
trucks strictly from serviceable units whose `equipmentId` starts with
`grain_truck`. `DEFAULT_CAPACITY_RESOURCES` is a floor, not a phantom slot.
`phaseCapacity` multiplies window hours by those counts, and the overhead
reserve is held back before dispatch. Extra acres therefore obtain real
schedulable capacity only when the agent buys/hires more kit/hands; the opening
fleet is sized for 40 acres, not for the ~675 catalog acres.

## Traced end to end

- **Purchase.** `buy_machine` prices from the catalog (new or used), adds factory
  options, refuses T2/T3 kit without persisted operator qualification, refuses
  duplicate equipment, derives the machine id from the persisted issued-id set
  (a caller id is ignored and echoed), records lead time and refuses an arrival
  past day 365. Cash is posted through `applyEffects`, the asset through
  `buyMachine` with `cashAlreadyPosted`, and the cost is added to the capex
  covenant funds. Optionally a `dealer_financing` term loan is issued first, so
  its proceeds fund the purchase in the same call.
- **Lease.** `lease_machine` prices from the catalog monthly rate through
  `leaseMachineCostCents`, charges month 1 immediately, and schedules months
  2–12 at 30-day intervals. `machineryLeaseNight` pays each due item and
  removes the machine (with a `LEASE_RETURN` notice) at expiry. Leased machines
  carry zero resale, so they add no machinery NAV.
- **Contractor.** `bookContractor` caps at the physically free crew-days from
  the seeded pool; a higher offered rate is accepted only to prove it cannot
  create crews. Cancellation forfeits 25 %.
- **Automation and power.** Automation assets are enterprise-scoped and
  duplicate-refused; Night rules execute only a serviced, powered, rule-bound
  asset; outages burn generator fuel and pause automation.

## Defects

- **LAND-04 (Medium)** — the capex covenant is fed only by machinery
  purchases, so land, structures, water and automation capital escape it.
- **LAND-12 (Low)** — `lease_machine` charges the first month at order time and
  schedules all twelve payments from the order day even when the catalog lead
  time delays delivery; the lease expiry is the twelfth payment day.

## Limits

No runtime probe. The automation/power handlers were verified by registration
and by the engine authorities named in the design docs; they were not executed.
