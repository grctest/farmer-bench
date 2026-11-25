# Stage 7 — Profit (herd-work day)

**Stage verdict:** Not verifiable.

**Scope:** reconcile session, drench, treatment, power and follow-up costs against weight, condition, mortality, withdrawal-blocked sales and NAV; repeat weigh/drench cycles and cross a year boundary.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Herd-work/sale tools provider-visible. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Settlement routes. |
| Handler | `src/farmbench/tools/registry/herd-work.ts`, `src/farmbench/tools/registry/animal-care.ts` | source-verified | Session/treatment costs. |
| Engine mutation | `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` | source-verified | Weight/withdrawal settle. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Night settlement. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | State bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | source-verified | Read-only. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `docs/reference/scripted-year-baseline.json` (committed-artifact) | source-verified / committed-artifact | Published seed flags checked bidirectionally. |

## Positive path

Session and drench costs post through `postLedgerEntry`; weight and withdrawal blocks settle through the Night tick and sale gate; NAV recomputes from canonical buckets. The committed reference verifies published `profitable` flags against recomputed profit (committed-artifact, not recomputed here).

## Negative / guard path

No fixed-seed season was executed, so no muster-persona terminal NAV is observed. The committed reference leaves seed 1 unprofitable and no muster band exists; the v4 symmetric weigh noise and HW-01's non-activating booking further limit realized payoff. Economic viability is not demonstrated.

## Findings

- HW-04 (High): no muster profitability band; committed seed 1 unprofitable — [findings-and-fixes.md](findings-and-fixes.md).
