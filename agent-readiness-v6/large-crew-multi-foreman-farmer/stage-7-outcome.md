# Stage 7 — Outcome (large crew)

**Stage verdict:** Not verifiable.

**Scope:** `delegationQuality`/`delegationQualityPct` in conduct, `get_worker_performance`, `get_action_capacity`, completed field/herd work and a fixed-seed 365-day result; extra hands create schedulable capacity, work settles, scores stay distinct and payroll/compliance reconcile to NAV.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Surface present. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Round/horizon gate. |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Transactional. |
| Engine mutation | `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`, `#delegationQuality`, `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` | source-verified | Quality/reliability/capacity. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#createLaborSystem` | source-verified | Night passes. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Commit checks. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Terminal NAV. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Wages/liabilities/NAV. |

## Positive path

Employed hands increase `schedulableCrewSlots`; performance, reliability and delegation quality remain separate inputs to conduct, and completed delegated work settles through the scheduler.

## Negative / guard path

Source-only analysis cannot prove a profitable crew season. CRE-01 can abort a run on re-delegation, and CRE-02 understates compliance cost. Committed whole-farm artifacts show a seed-1 loss and no crew-pure reference exists.

## Findings

- CRE-03 (High): no crew-pure profitable evidence — [findings-and-fixes.md](findings-and-fixes.md).
