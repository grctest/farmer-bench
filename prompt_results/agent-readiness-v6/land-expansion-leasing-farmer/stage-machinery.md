# Stage 6 — Machinery

The machinery tools should use catalog/engine pricing, honor capacity, fuel/parts, automation power/service and contractor booking/cancellation, and give extra acres real schedulable capacity.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `buy_machine` (`src/farmbench/tools/registry/machinery.ts:820`), `lease_machine` (`:1653`), `hire_contractor` (`machinery/hire-contractor.ts:193`), plus automation/power tools. | source-verified |
| Engine pricing | `buyMachine` (`equipment-acquisition.ts:53`), `sellMachine` (`:83`), `leaseMachineCostCents` (`:107`). | source-verified |
| Contractor | `bookContractor` (`contractor-capacity.ts:354`); cancellation penalty `cancellationPenaltyCents` (`:456-466`). | source-verified |
| Automation | `buyAutomationAsset` (`automation-assets.ts:146`), `serviceAutomationAsset` (`:462`). | source-verified |
| Power | `installGenerator` (`power-system.ts:456`), `advancePowerNight` (`:342`). | source-verified |
| Schedulable capacity | `capacityResourcesForState` (`scheduler/capacity.ts:326`). | source-verified |

## Trace

- Engine mutation: machinery fleet, automation assets, generator, contractor bookings.
- Scheduler/Night: capacity resources feed work-order scheduling; power Night.
- Persisted state/invariants: asset condition, fuel, service.
- Observation: `get_automation_status`, `get_power_status`, `get_contractor_market`.
- Ledger/NAV: purchase/lease/service costs; asset value.
- Source symbols: `equipment-acquisition.ts#buyMachine`, `contractor-capacity.ts#bookContractor`, `capacity.ts#capacityResourcesForState`.
- Evidence class: source-verified.
