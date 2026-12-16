# Stage 6 - Machinery

Goal: contractor market, machine buy/lease/hire/lay-up, automation buy/service/status, grid outage, power status, generator refuel; catalog/engine pricing, capacity, fuel/parts, automation power/service, contractor booking/cancellation, and whether extra acres obtain real schedulable capacity.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | machinery, repair, auction, contractor, automation and power tools registered | committed-artifact |
| Reachable | pass | needs cash and, for automation, an enterprise scale match | committed-artifact |
| Executed | pass | `buyMachine`/`leaseMachineCostCents`; `bookContractor` reserves crew days; `buyAutomationAsset` posts capital; `advancePowerNight` burns fuel | committed-artifact |
| Effective | pass | `capacityResourcesForState` derives machines/trucks from the serviceable delivered fleet; contractor rate rises with booked fraction and refuses at zero capacity | committed-artifact |
| Observable / recoverable | pass | status tools publish condition, reserve and paused automation with enabling tools | committed-artifact |
| Settled / durable | pass | selling a generator clears capacity, fuel and transfer switch; automation maintenance billed once per asset-year | committed-artifact |

## Trace

- Tools: the machinery/automation group above.
- Owner symbols: `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`; `src/farmbench/engine/contractor-capacity.ts#bookContractor`; `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset`; `src/farmbench/engine/power-system.ts#installGenerator`, `#advancePowerNight`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`.
- Ledger/NAV: machinery, automation, fuel, contractor expense.

## Findings

None confirmed.
