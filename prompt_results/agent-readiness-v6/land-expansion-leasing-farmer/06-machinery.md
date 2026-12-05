# 6 Machinery — Fully functional at source level (source-verified)

| Capability | Evidence |
|---|---|
| `buy_machine`/`sell_machine`/`lease_machine` | `engine/equipment-acquisition.ts:buyMachine:53, sellMachine:83, leaseMachineCostCents:107` — catalog/engine pricing, caller price ignored (machinery registry); lien guard on sale |
| `get_contractor_market`, `hire_contractor` | availability gated `externalLaborAllowed` in `availableToolsForState` (registry.ts:757); `bookContractor` (contractor-capacity.ts:354) capacity-checked booking; Night `settleDueContractorBookings` (labor-system.ts:847) |
| `lay_up_machine` | machinery domain (automatic lay-up in single ruleset, README) |
| `buy_automation`/`service_automation`/`get_automation_status` | `automation-assets.ts:buyAutomationAsset:142, serviceAutomationAsset:458`; Night maintenance/labour charges in runNightAutomations (`automation.ts:514-515`); power-gated execution (`powerAvailable` :529) |
| `report_grid_outage`/`get_power_status`/`refuel_generator` | power-system.ts (stage 5) |
| Real capacity for added acres | `scheduler/capacity.ts:capacityResourcesForState:365` — live callers scheduler/index.ts:699,2028, herd-work.ts:211, observe-views.ts:3623. New fields from buy_land/create_lease enter scheduler field list; capacity derives from owned machines/crews in state, not caller assertion |

Contractor cancellation terms / fuel & parts: contractor booking records
priced terms (registry description, hire-contractor.ts:196); automation
service posts engine cost. No caller-controlled machine price traced.
