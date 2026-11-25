# Stage 7 — Profit (crops-only)

**Stage verdict:** Not verifiable.

**Scope:** Reconcile a fixed-seed 365-day rotation through seed, fertilizer, fuel, drying, freight, insurance/FSA costs, receivables, inventory and NAV; repeat a second crop/season path and verify guard failures and terminal state.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Surface present. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Round/horizon gate. |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Transactional. |
| Engine mutation | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/run-config.ts#resolveRunConfig` | source-verified | Standard/realism paths. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Settlement runs. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Commit checks. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Terminal NAV. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Cash/inventory/NAV. |

## Positive path

A correct agent can in principle plant, tend, harvest, dry, store, haul and sell a crop with balanced postings and terminal NAV.

## Negative / guard path

Source-only analysis cannot prove profitability. CRP-01 blocks safe recovery of a failed completed haul settlement, and CRP-02 permits zero-cost drying; both distort any 365-day margin. Committed whole-farm artifacts show a seed-1 loss and no crops-pure profitable reference exists.

## Findings

- CRP-03 (High): no crops-pure profitability evidence — [findings-and-fixes.md](findings-and-fixes.md).
