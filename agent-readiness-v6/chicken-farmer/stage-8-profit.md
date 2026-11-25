# Stage 8 — Profit (chicken)

**Stage verdict:** Not verifiable.

**Scope:** Reconcile a fixed-seed 365-day layer/broiler cycle through feed, bedding, health, predation, labor and sale revenue to cash, receivables, inventory and NAV; repeat a cycle and verify invariants and terminal state.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Full tool surface present. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Round/horizon gates source-verified only. |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Transactional invocation. |
| Engine mutation | `src/farmbench/engine/tick.ts#runTick` | source-verified | Canonical 1460-tick year (design contract). |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#createLaborSystem` | source-verified | Night domain passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Recomputed at commit/persisted read. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Terminal NAV view. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | NAV buckets include livestock/inventory. |

## Positive path

A correct agent can in principle complete a 365-day season through the public surface: buy/register birds, feed, collect, process and sell, with postings reconciled by `assertStateInvariants` and `scoreFarmRun`.

## Negative / guard path

Source-only analysis cannot prove a season completes or that a persona margin is positive. The committed whole-farm baseline reports a seed-1 loss, and no poultry-pure driver exists. Multiple source-verified value-creation defects (CHK-01/02/03/04/05) mean any measured margin would be unreliable until fixed.

## Findings

- CHK-09 (High): no persona-pure profitability evidence — committed-artifact plus source integrity defects; see [findings-and-fixes.md](findings-and-fixes.md).
