# Stage 3 — Scheduling (maintenance-shop farmer)

**Stage verdict: Partially functional.** `schedule_maintenance` is registered and has a live Night completion caller, and service cost preview/cash failure are state-derived. The alert surface still names no enabling tool.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `schedule_maintenance` | machine id, service day/kind | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries:690`, order 47, phase `M/A/E` | schedules a service job; cost from `machineMaintenanceCostCents` (`src/farmbench/engine/machinery.ts:223`) | `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:217`) owns Night service completion and return-to-service | `INSUFFICIENT_CASH` rejection; notices | source-verified |
| `manage_shop action=due` | read | `shopToolEntries` | `maintenanceDue` (:204) | — | `shopAlerts` :373, no enablingTool | source-verified |

## Complete trace

The maintenance entry is provider-visible and not a placeholder. Its handler debits or previews `machineMaintenanceCostCents`, which is derived from the machine's condition/fleet profile rather than a caller cost argument. `createMachinerySystem` is the live Night system that executes due service; `readyTickAfterDays` (`machinery.ts:923`) converts downtime days to ticks, and the machine returns to service on the ready tick. Cash failure is a typed domain rejection rather than a crash because handler exceptions pass through `classifyToolError` (`src/farmbench/tools/tool-codes.ts`) at `dispatcher.ts:1440`.

Residual MSH-05: `shopAlerts` events do not carry `enablingTool`, so a due alert tells the agent *what* is overdue but not *which tool/argument* clears it. The status tool still exposes `dueInHours`, so the countdown itself is no longer missing.

## Findings raised in this stage

- MSH-05 residual (Low): `shopAlerts` lacks `enablingTool` even though `maintenanceDue` now exposes a countdown.
