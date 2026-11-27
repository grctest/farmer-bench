# Stage 7 — Profit (solo)

**Stage verdict:** Not verifiable.

**Scope:** Reconcile a fixed-seed 365-day solo year through owner hours, machinery/fuel, input costs, injury downtime and sales to cash and NAV; repeat a cycle and verify terminal state and invariants, treating the scripted year as committed-artifact only.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Surface present. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Round/horizon gate. |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Transactional. |
| Engine mutation | `src/farmbench/engine/tick.ts#runTick` | source-verified | Canonical year. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Night/carry-over. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Commit checks. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Terminal NAV. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/runner/scripted.ts#runScriptedFarmYears` | source-verified; committed-artifact for baseline | Scripted driver is a regression artifact, not a solo evaluation. |

## Positive path

A no-hire agent can in principle complete a season with owner-only work orders, rest/resume and sales, with balanced postings and terminal NAV.

## Negative / guard path

Source-only analysis cannot prove profitability. The committed baseline reports a seed-1 whole-farm loss and is not a solo-pure control; SOL-02/03 and shared CHK-02/05 distort owner cost and NAV.

## Findings

- SOL-01 (High): no solo-pure profitable evidence — [findings-and-fixes.md](findings-and-fixes.md).
