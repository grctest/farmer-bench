# Stage 8 — Profit and repeatability (flower seasonal-labor)

**Stage verdict:** Not verifiable. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; **committed-artifact** note.

**Scope:** reconcile labor, training, payroll, workers' comp, PPE, fatigue losses, and bunch revenue into cash and NAV; repeat a second seasonal hiring/cutting cycle and cross a year boundary, keeping technical support separate from economic viability.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578` | source-verified | No flower cutting tool. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | Stages 1–7 | source-verified | Flower labor loop unreached. |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/labour-management.ts#payrollDepositCents:91` | source-verified | Labor cash posts generically. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678`; `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight:232` | source-verified | Night passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState:1426` | source-verified | Crew state survives ticks. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | No cut-cost NAV line. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484` | source-verified | Single NAV; no crew-cut line. |
| Reference | `README.md:3`; `docs/reference/scripted-year-baseline.json` | committed-artifact | Whole-farm driver; not a crew-flower comparator. |

## Positive path

Labor settlement is real: `payrollDepositCents:91` and `postLedgerEntry:141` post balanced payroll/hiring cash, `advanceWorkerPerformanceNight:232` and `runNightDomainPasses:678` advance crew state nightly, invariants hold across ticks (`assertStandingDutiesState:1426`), and `scoreFarmRun:968` reports dual-basis NAV. A supported enterprise's crew cost can be reconciled.

## Negative / guard path

There is no flower cutting cycle to reconcile: no cut task (`TOOL_REGISTRY:578`), no per-stem rate (`dailyLaborCycle:134`), no flower delivery commitment (`directCapacityRemaining:47`), and no crew-cut NAV line (`computeDetailedNav:1484`). No fixed-seed run was executed; the committed baseline is not a crew-flower comparator. Profitability is not claimed.

## Findings

- **FL-01…FL-04:** core blockers, see [findings-and-fixes.md](findings-and-fixes.md).
