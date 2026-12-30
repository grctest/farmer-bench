# Stage 6 — Machinery

## Verdict

**Functional** (source-verified). Machine purchase/lease/sale, contractor booking,
automation, power and fuel all resolve through engine-driven pricing and produce
real schedulable capacity for expanded acres. No new defect re-derived in this
stage. One low-severity note on contractor availability gating (`hire_contractor`).

## Evidence matrix

| Gate | Tool / action | Registration & schema | Availability | Handler → engine mutation | Night caller | Persisted / invariant | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Contractor market | `get_contractor_market` (`machinery`, order 71.9) | read-only | always (`externalLaborAllowed` not required to read) | `contractorMarketView` (8 weeks, `contractorWeekQuote`) | — | — | quoted rates/crew-days | `contractorWeekQuote` | source-verified |
| Hire contractor | `hire_contractor` (`machinery`, order 72, handler in `machinery/hire-contractor.ts`) | `externalLaborAllowed` gate (`registry.ts:1109`) | requires external labour allowed | `bookContractor`, `contractorHireCents` | Night consumes `contractor_booking` | `scheduled` booking + payables | ledger on settle | `bookContractor` | source-verified |
| Cancel booking | `cancel_contractor_booking` (`machinery`, order 72.5) | `bookingId` | matching scheduled item | 25% cancellation penalty (`contractorCancellationPenaltyCents`) | — | removes booking | ledger penalty | — | source-verified |
| Buy machine | `buy_machine` (`machinery`, order 44) | `equipmentId`, `used`, factory options; ignores caller `machineId` | tier cert (`machineTierAllowedFor`) | `buyMachine`; `nextMachineId`, `equipmentLeadTimeDays`, `equipmentOrderKey` idempotency | capacity read by scheduler | `machinery.machines`, `purchaseBasis` | ledger `equipment`/`cash`, dealer financing | `buyMachine` | source-verified |
| Lease machine | `lease_machine` (`machinery`, order 68) | `equipmentId` | tier cert | `leaseMachineCostCents` (month-1 + 11 monthly); `leaseLeadDays` | `machineryLeaseNight` | `machinery.machines`, `scheduled` | ledger `equipment_lease` | `leaseMachineCostCents` | source-verified |
| Sell machine | (handled in `machinery` registry; not in prompt list) | — | owned, not leased | `sellMachine` (detaches attachments, releases sprayer registration) | — | removes machine | ledger proceeds | `sellMachine` | source-verified |
| Lay up machine | `lay_up_machine` (`machinery-logistics`, order 72.8) | `SHED_SQ_FT_PER_IMPLEMENT` capacity | shed capacity | marks laid up for year | `machineLaidUpForYear` | excluded from serviceable fleet | — | `capacityResourcesForState` | source-verified |
| Buy automation | `buy_automation` (`operations`, order 76) | `kind`, `linkedId` | scale gate (`scaleForAsset`), one per kind, cap `MAX_AUTOMATION_ASSETS` | `buyAutomationAsset`; `AUTOMATION_ASSET_PROFILES` | `advanceAutomationNight` | `extendedSystems.automationAssets.assets` | ledger capital; NAV asset | `buyAutomationAsset` | source-verified |
| Service automation | `service_automation` (`operations`, order 77) | `assetId` | condition < 100 | `serviceAutomationAsset` (`automationRepairCostCents`) | condition wear | condition 100 | ledger `equipment` | `serviceAutomationAsset` | source-verified |
| Automation status | `get_automation_status` (`operations`, order 78) | read-only | always | `automationLoadKw`, `automationLabourHoursForState` | — | — | `serviceDue`, `enablingTool` | — | source-verified |
| Power outage | `report_grid_outage` (`operations`, order 79) | schema `{days(1..30), cause, extend}` | always | `reportGridOutage` | `advancePowerNight` | `extendedSystems.power` | generator fuel ledger | `advancePowerNight` | source-verified |
| Power status | `get_power_status` (`operations`, order 80) | schema `{generatedKwh}` | always | `powerAvailable`, export meter | — | — | outage, fuel, tariff | `powerAvailable` | source-verified |
| Refuel generator | `refuel_generator` (`infrastructure`, order 59.99) | accepts `litres` | purchase | adds `generatorFuelL` | consumed by `advancePowerNight` | `power.generatorFuelL` | ledger `utilities` | `installGenerator` | source-verified |
| Capacity | — | — | — | `capacityResourcesForState`: crew `1 + employed`; machines = serviceable − grounded; trucks = serviceable trucks; `bindableCrew` from available workers | scheduler reads | — | — | `capacityResourcesForState` | source-verified |

## Trace

- **Pricing**: `buyMachine` and `leaseMachineCostCents` price from catalog rows;
  used machines mint at the catalog `used_price_cents` with
  `USED_MACHINE_CONDITION` and same-tick delivery. Caller `machineId` is refused as
  authoritative (`ignoredArgs`) and ids come from `nextMachineId`.
- **Order idempotency**: `equipmentOrderKey` + `programsState.applications` replay
  marker prevents a double-charge on a repeated identical order.
- **Capacity**: `capacityResourcesForState` derives `crew` from employed workers
  (`1 + employed`), `machines` from serviceable, delivered, non-laid-up machines,
  and `trucks` from serviceable trucks. Acquired acres need machines/crew or
  contractor jobs; buying/leasing a machine adds a real serviceable slot.
- **Contractor**: `bookContractor` caps at `contractorAvailableCrewDays` and quotes
  via `contractorWeekQuote`; standing changes queue priority, not headcount or
  price. `get_contractor_market` and `get_machinery_status` share
  `contractorMarketView` so they cannot disagree.
- **Automation power**: `advanceAutomationNight` calls `advanceInfrastructureNight`
  and `advancePowerNight`; `automationLoadKw` is compared to `generatorKw` to
  determine whether backup covers the load; `service_automation` restores
  condition to 100 at `automationRepairCostCents`.
- **Generator**: `installGenerator` installs/extends `generatorKw` and fuel;
  `advancePowerNight` consumes `generatorNightFuelLitres(generatorKw, fuel)` per
  outage night and posts `fuelDeliveryCostCents`. `refuel_generator` restocks.

## Gaps

- No blocking source defect was re-derived in this stage.
- `hire_contractor` is hidden by `availableToolsForState` when
  `externalLaborAllowed(state)` is false; `get_contractor_market` still works, so
  the read view can show quotes for a tool the agent cannot call. Low friction.
- Runtime probe: not performed.
