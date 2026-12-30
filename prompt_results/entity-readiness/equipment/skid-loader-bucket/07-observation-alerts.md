# Stage 7 — Observation and alerts

**Verdict: Fully functional (source-verified).** Evidence class:
`source-verified`.

## What is checked

`get_machinery_status`, configure status and `buildObservation` disclose
`skid_loader_bucket`'s condition, hours, attachment state, service due and next
enabling tool.

## Trace

| Surface | Fields / detail | Evidence |
|---|---|---|
| `get_machinery_status` (order 43, phase `*`) | one row per `state.machinery.machines` record: `machineId`, `equipmentId`, `condition`, `engineHours`, `outOfService`, `hoursUntilService`/`dueInHours`, `odometerKm`/`dueInKm`, `grounded`, `delivered`, `fuelTankL`/`fuelCapacityL`/`lowFuelReserve`, `coldStartRiskPct`, `leased`/lease expiry, `laidUp`, `mudWorkHours`, `weatherWearDeltaPct`, `attachmentId`, `headerId`, `configure`, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `conditionAtResaleCents` | source-verified |
| `get_machinery_status` pre-purchase block | catalog lead times and prices for every machine, including `skid_loader_bucket` (150,000 / 75,000 / 4,000) | source-verified |
| `configure_machine` response | `attachmentId`, `attachChanged`, `switchHours`, `switchKm`, `preWorkQuote`, `plannedOnly` / `affectedOrderId` | source-verified |
| `buildObservation` | `observation.infrastructure.machines[]`: `machineId`, `condition`, `grounded`, `available`, `coldStartRiskPct`, `mudWorkHours`, `laidUp`, `readyTick`, `enablingTool: 'repair_machine'` when grounded; `observation.infrastructure.structures[]`: `condition`, `resaleValueCents`, `enablingTool: 'repair_structure'` when ≤ 20; `observation.infrastructure.assetWatch` unifies paused orders and held machines | source-verified |
| Deadlines | `observe-alerts` pushes `shop:due_service:<machineId>` with `schedule_maintenance` as enabling tool for every machine with `machineServiceOverdue` | source-verified |
| Alerts | `machine:cold_start` (`refuel`), `machine:laid_up` (`unlay_machine`), `machine:mud` (`get_field_status`), `machine:condition_service` (`repair_machine`) | source-verified |
| Notices | `SERVICE_DUE`, `MACHINE_GROUNDED`, `FROZEN_GROUND`, `MAINTENANCE_COMPLETED`, `MAINTENANCE_DEFERRED`, `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `STRUCTURE_CONSTRUCTED` (unique ids) | source-verified |
| Enabling-tool integrity | `noticeEnablingTool` normalises hints and validates them against provider-visible registry names at registry install | source-verified |

## Findings

- **SLB-L4** (Low) — the attachment-capability refusal in
  `machineCapabilityVerdict` returns no `enablingTool`.
- No observation gap found for the bucket itself; `get_machinery_status`
  publishes its rows separately from the loader.
