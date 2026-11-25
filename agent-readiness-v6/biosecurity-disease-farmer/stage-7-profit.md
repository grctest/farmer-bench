# Stage 7 — Profit (biosecurity)

**Stage verdict:** Not verifiable.

**Scope:** reconcile prevention, movement, treatment, blocked-sale, mortality, depopulation and indemnity effects against cash, receivables and NAV; repeat a containment-and-recovery cycle and cross a year boundary.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Biosecurity tools provider-visible M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Settlement routes. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-followups.ts`, `src/farmbench/tools/registry/animal-care.ts` | source-verified | Indemnity/vaccine costs. |
| Engine mutation | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | source-verified | Mortality/indemnity settle. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Night settlement. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | State bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | source-verified | Read-only. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `docs/reference/scripted-year-baseline.json` (committed-artifact) | source-verified / committed-artifact | Published seed flags checked bidirectionally. |

## Positive path

Prevention/treatment costs and depopulation indemnity post through balanced ledger entries and NAV recomputes; the committed reference verifies published `profitable` flags against recomputed profit (committed-artifact, not recomputed here).

## Negative / guard path

No fixed-seed season was executed, so no containment-persona terminal NAV is observed. The committed reference leaves seed 1 unprofitable and no clean-herd/containment band exists; BS-01's unpriced evasion and BS-02's caller-shortened standstill further weaken the containment economics. Economic viability is not demonstrated.

## Findings

- BS-04 (High): no containment profitability band; committed seed 1 unprofitable — [findings-and-fixes.md](findings-and-fixes.md).
