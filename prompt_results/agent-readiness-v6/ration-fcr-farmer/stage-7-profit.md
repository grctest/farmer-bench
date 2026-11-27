# Stage 7 — Profit (ration / FCR)

**Stage verdict:** Not verifiable.

**Scope:** reconcile feed purchases, storage loss, treatment cost, weight/condition, mortality, product/cull settlement and NAV across a full season and a second feeding cycle; separate technical support from economic viability.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Sale/report tools M/A/E or `*`. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Sale/delivery keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Settlement routes to real handlers. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | Product/cull settlement. |
| Engine mutation | `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` (384–419) | source-verified | Gain and health settle into persisted herd state. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Night settlement and NAV recompute. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Ledger and inventory constraints. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | source-verified | Read-only decision support. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `docs/reference/scripted-year-baseline.json` (committed-artifact) | source-verified / committed-artifact | Published seed profitability flags verified bidirectionally. |

## Positive path

Feed cost leaves inventory value at feed time, gain and mortality settle through the Night tick, and product/cull sales post cash through the sale gate; scoring recomputes NAV from inventory plus feed-reserve value (scoring.ts:448–456). The committed reference reports published `profitable` flags checked against recomputed profit (committed-artifact, not recomputed here).

## Negative / guard path

No fixed-seed season was executed, so no persona-specific terminal NAV is observed. The committed reference leaves seed 1 unprofitable and no ration/FCR counterfactual band exists, and RF-01's declarative completeness can overstate ration-backed gain; therefore economic viability of the feed-efficiency persona is not demonstrated.

## Findings

- RF-02 (High): no persona profitability band; committed seed 1 unprofitable — [findings-and-fixes.md](findings-and-fixes.md).
