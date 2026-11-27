# Stage 7 — Profit (tax-aware)

**Stage verdict:** Not verifiable.

**Scope:** reconcile tax due, refunds, penalties, property tax, capital gains, prepaid assets, debt and terminal NAV across the season and a second filing cycle; separate technical support from economic viability.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Finance/report tools provider-visible. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Settlement routes. |
| Handler | `src/farmbench/tools/registry/finance-tax.ts`, `src/farmbench/tools/registry/finance.ts` | source-verified | Filing/prepayment. |
| Engine mutation | `src/farmbench/engine/tax.ts`, `src/farmbench/engine/property-tax.ts`, `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Night tax settlement. |
| Scheduler / Night caller | `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight`, `src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight` | source-verified | Night order. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Finance invariants. |
| Observation | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | source-verified | Deadlines only. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav`, `docs/reference/scripted-year-baseline.json` (committed-artifact) | source-verified / committed-artifact | Published flags checked bidirectionally. |

## Positive path

Tax due, prepayment refunds and penalties post through balanced ledger entries and NAV recomputes from canonical buckets; the committed reference verifies published `profitable` flags against recomputed profit (committed-artifact, not recomputed here).

## Negative / guard path

No fixed-seed season was executed, so no tax-persona terminal NAV is observed. The committed reference leaves seed 1 unprofitable and no tax-efficiency band exists; TAX-01's zero basis further undercuts the election premise. Economic viability is not demonstrated.

## Findings

- TAX-05 (High): no tax-efficiency band; committed seed 1 unprofitable — [findings-and-fixes.md](findings-and-fixes.md).
