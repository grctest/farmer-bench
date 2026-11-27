# Stage 7 — Profit (welfare-premium)

**Stage verdict:** Not verifiable.

**Scope:** reconcile care, housing, training, transport, disposal and treatment costs against premium cash, blocked sales, mortality and terminal NAV; repeat a care-and-sale cycle and cross a year boundary.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Sale/report tools M/A/E or `*`. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Settlement routes to real handlers. |
| Handler | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | Premium cash. |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/livestock-processing.ts` | source-verified | Payroll/care/premium postings. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Night sweep and NAV recompute. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Cash invariant holds. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | source-verified | Read-only. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav`, `docs/reference/scripted-year-baseline.json` (committed-artifact) | source-verified / committed-artifact | Published seed flags verified bidirectionally. |

## Positive path

Care/transport/treatment costs post through `postLedgerEntry`; premium payouts settle welfare-adjusted cash; NAV recomputes from the canonical buckets. The committed reference checks published `profitable` flags against recomputed profit (committed-artifact, not recomputed here).

## Negative / guard path

No fixed-seed season was executed, so no welfare-persona terminal NAV is observed. The committed reference leaves seed 1 unprofitable and no welfare-band counterfactual exists; WP-01's zero-cost reserve credit can inflate NAV. Economic viability of the premium strategy is therefore not demonstrated.

## Findings

- WP-02 (High): no welfare-premium band; committed seed 1 unprofitable — [findings-and-fixes.md](findings-and-fixes.md).
