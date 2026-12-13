# Stage 6 - Machinery

Extra acres must obtain real schedulable capacity from owned or leased machines, contractors, and powered automation.

## Trace

- **Exposed.** `get_contractor_market`, `buy_machine`, `lease_machine`, `hire_contractor`, `lay_up_machine`, `buy_automation`, `service_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status`, `refuel_generator`.
- **Reachable.** Machines come from the catalog; contractor bookings need market capacity; automation needs cash and the catalog profile; power needs a generator and fuel.
- **Executed.** `buyMachine`/`sellMachine` price from catalog and condition; `leaseMachineCostCents` prices machine leases; `bookContractor` checks seeded market crew-days versus the farm's booked crew-days for the week and can refuse with next-week guidance; `buyAutomationAsset` posts capital and installs a generator through `installGenerator`; `serviceAutomationAsset` restores condition; `advancePowerNight` burns fuel and advances outages.
- **Effective.** `capacityResourcesForState` counts delivered, serviceable machines minus grounded units and derives crew from payroll; extra acres therefore meet real machine/crew slots. Automation rules skip without power.
- **Observable.** Contractor market quotes, remaining capacity, automation status, paused assets, power status and generator reserve alerts are published.
- **Settled.** Purchases, leases, contractor bookings and fuel post through the ledger; machine and automation values enter NAV.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Buy/sell machine | `buy_machine`/`sell_machine` | `buyMachine`/`sellMachine` | fleet | - | [[src/farmbench/engine/equipment-acquisition.ts#buyMachine]] | source-verified |
| Lease machine | `lease_machine` | `leaseMachineCostCents` | lease booking | Night rent | [[src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents]] | source-verified |
| Contractor | `hire_contractor` | `bookContractor` | booking | - | [[src/farmbench/engine/contractor-capacity.ts#bookContractor]] | source-verified |
| Automation | `buy_automation` | `buyAutomationAsset` | asset + power | Night rules | [[src/farmbench/engine/automation-assets.ts#buyAutomationAsset]] | source-verified |
| Generator | `refuel_generator` | `installGenerator`/`advancePowerNight` | fuel, outage | `runNightAutomations` | [[src/farmbench/engine/power-system.ts#installGenerator]], [[src/farmbench/engine/power-system.ts#advancePowerNight]] | source-verified |

## Result

**Fully functional.** Expanded acres translate into real slots and real contractor/power constraints. Not runtime-probed.
