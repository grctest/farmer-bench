# Stage 6 — Machinery

**Verdict:** Fully functional. Catalog/engine pricing, capacity, fuel/parts, automation power/service, contractor booking and real machine/crew slots are live for expanded acres.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Buy/lease/sell machine | `src/farmbench/engine/equipment-acquisition.ts#buyMachine:53`, `#sellMachine:83`, `#leaseMachineCostCents:107` | source-verified | pass |
| Contractor capacity | `src/farmbench/engine/contractor-capacity.ts#bookContractor:352` | source-verified | pass |
| Automation | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset:142`, `#serviceAutomationAsset` (recently wired) | source-verified | pass |
| Power/generator | `power-system.ts#installGenerator:322`, `#advancePowerNight:232` | source-verified | pass |
| Schedulable capacity | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:193` | source-verified | pass |

## Complete trace

- **Exposed:** `get_contractor_market`, `buy_machine`, `lease_machine`, `hire_contractor`, `lay_up_machine`, `buy_automation`, `service_automation`, `get_automation_status`, `report_grid_outage`, `refuel_generator` registered once.
- **Reachable:** requires cash/standing; contractor booking has capacity and cancellation.
- **Executed:** handlers price from catalog/state; automation requires power/service; Night updates condition and power.
- **Effective:** purchased/leased machines and crews add real schedulable slots through `capacityResourcesForState`; no caller-forged capacity.
- **Observable/recoverable:** status tools disclose capacity/fuel/parts; outage reports name enabling tools.
- **Settled/durable:** capital posts once; condition/resale bounded; snapshots survive ticks.
- **Repeatable/economical:** second acquisition cycle works; payback not runtime-probed.
- No open finding in this stage.
