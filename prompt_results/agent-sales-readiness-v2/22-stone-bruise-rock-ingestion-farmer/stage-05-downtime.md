# Stage 5 - Downtime

Verify the resulting downtime consumes field-work days and blocks work orders.

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Downtime applied | `applyHarvestDowntime(machines, machineId, ticks, days)` | `src/farmbench/engine/crop-completion-harvest.ts:865-873` | source-verified |
| Machine seam | `readyTick`, `outOfService: true`, `partsStatus: 'ordered'` | `src/farmbench/engine/harvest.ts:538-567` | source-verified |
| Stamped on result | `rockIngestionDowntimeDays` | `src/farmbench/engine/crop-completion-harvest.ts:1422-1423` | source-verified |
| Work-order activation block | skips `outOfService` machines | `src/farmbench/tools/registry/scheduler.ts:738` | source-verified |
| Zone assignment block | `!machine.outOfService` | `src/farmbench/tools/registry-work-order-zones.ts:290` | source-verified |
| Repair clearing | Night `completeReadyRepairs` clears when ready tick elapses | `src/farmbench/engine/machinery-system.ts:1038-1054` | source-verified |

## Trace

Downtime is not cosmetic: the machine is marked out of service with a future ready tick, the
scheduler and zone binder refuse it, and the Night pass restores it only after the tick.

## Verdict

Fully functional.
