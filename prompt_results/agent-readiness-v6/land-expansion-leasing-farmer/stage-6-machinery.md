# Stage 6 — Machinery

**Verdict:** Fully functional. Machine purchase/lease/sale, contractor booking/cancellation, automation service/power and generator fuel are live with catalog-derived pricing and real schedulable slots.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Machine pricing | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents` | source-verified | pass |
| Contractor capacity | `src/farmbench/engine/contractor-capacity.ts#bookContractor` | source-verified | pass |
| Automation | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset` | source-verified | pass |
| Power/generator | `src/farmbench/engine/power-system.ts#installGenerator`, `#advancePowerNight`; `scheduler/capacity.ts#capacityResourcesForState` | source-verified | pass |

## Complete trace

- **Exposed:** machinery/auction/configure/repair/grid tools registered once; `get_contractor_market`, `get_power_status`, `get_automation_status` reads live.
- **Reachable:** bounded by cash, catalog price and owner hours; `hire_contractor` gated by `externalLaborAllowed`.
- **Executed:** purchases create state-bound machines; contractor bookings consume capacity; automation needs service/power.
- **Effective:** extra acres obtain real schedulable crew/machine slots (`capacityResourcesForState:198-238`).
- **Observable/recoverable:** market/status reads disclose price, condition, fuel and service state.
- **Settled/durable:** equipment state persists; lease/repair post once.
- **Repeatable/economical:** a second purchase cycle works; payback not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Historical stage analysis above is retained; no runtime probe was run.
