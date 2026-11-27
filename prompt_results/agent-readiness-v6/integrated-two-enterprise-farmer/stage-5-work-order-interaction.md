# Stage 5 — Work-order interaction

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

Competing `plant_field`, `harvest_field`, forage, and livestock chores: activation, scheduler priority, preemption, carry-over, pause/resume, and overdue auto-cancel without losing an enterprise's work.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry/scheduler-verification.ts` | scheduler/activation tools registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `workOrderId`, `conditions` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | scheduler invokes | bind/queue/verify orders |
| Engine mutation | `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | shared capacity, queued activation, preemption leaves resumable orders |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night scheduler calls carry-over |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | work orders survive ticks |
| Observation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | pause/resume conditions have enabling tools |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | completed work feeds production |

## Positive path

`capacityResourcesForState` derives one capacity pool from fleet/payroll; both enterprises' orders compete through `runScheduler`, bind qualified resources, or queue. `autoResumeDecision` preserves resumable orders through preemption and is called by the Night scheduler and scheduler tools.

## Negative / guard path

Weather/machine pauses emit resumable notices; overdue auto-cancel is guarded so one enterprise's work is not silently dropped. Capacity shortfalls do not consume seed or charge for an order that never runs.

## Findings

No stage-specific finding.
