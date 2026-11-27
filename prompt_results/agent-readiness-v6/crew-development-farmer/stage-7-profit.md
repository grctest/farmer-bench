# Stage 7 — Profit (crew-development)

**Stage verdict:** Not verifiable.

**Scope:** reconcile hiring, training, certification, wages, review withholding, incidents and work quality against output and terminal NAV; repeat assignment-review-payroll cycles and cross a year boundary.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Labour tools provider-visible M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Settlement routes. |
| Handler | `src/farmbench/tools/registry/labor.ts`, `src/farmbench/tools/registry/labor-payroll.ts` | source-verified | Hiring/payroll. |
| Engine mutation | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labour-management.ts#jobSatisfaction`, `src/farmbench/engine/task-assignments.ts#gradeTaskWork` | source-verified | Wages/quality settle. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#createLaborSystem` | source-verified | Night payroll/delegation. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Finance invariants. |
| Observation | `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection` | source-verified | Payroll/ramp readouts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `docs/reference/scripted-year-baseline.json` (committed-artifact) | source-verified / committed-artifact | Published seed flags checked bidirectionally. |

## Positive path

Hiring/training/certification costs, wages and withheld pay post through `postLedgerEntry`; work quality feeds `gradeTaskWork` and harvest completion; NAV recomputes from canonical buckets. The committed reference verifies published `profitable` flags against recomputed profit (committed-artifact, not recomputed here).

## Negative / guard path

No fixed-seed season was executed, so no crew-persona terminal NAV is observed. The committed reference leaves seed 1 unprofitable and no crew-specific band with skill/cert/factor actuals exists; CD-01/CD-02 limit realized crew payoff. Economic viability is not demonstrated.

## Findings

- CD-06 (High): no crew profitability band; committed seed 1 unprofitable — [findings-and-fixes.md](findings-and-fixes.md).
