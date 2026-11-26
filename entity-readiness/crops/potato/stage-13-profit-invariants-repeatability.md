# Stage 13 — Profit, invariants and repeatability

The ledger/NAV/invariant spine is live and potato lots/grades/receivables survive ticks and year boundaries; a fixed-seed 365-day potato season cannot be verified source-only, and the scripted reference has no potato path.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Ledger double-entry, NAV includes graded lots/cash/receivables | source-verified | PASS | `ledger.ts#postLedgerEntry:132#assertLedgerBalanced`; `scoring.ts#scoreFarmRun:813`, `#computeNav`, inventory sum `:452-454` |
| Invariants survive next tick/phase/year | source-verified | PASS | `tick.ts#runTick:80` checks invariants each tick; `state/invariants.ts#assertStateInvariants:89`; persisted reads re-check (`code-quality-improvements.md`) |
| 550 cwt/ac × 1,200¢/cwt gross can be moved by grade/blight/cure/rot/plow | source-verified | PASS (mechanisms) | `crop-completion.ts:1138-1184` fold; `crop-quality.ts` factors; no runtime magnitude |
| Second-season rotation/plow durable | source-verified | PARTIAL | `fieldHistory`/`plowRequiredNext` persist; penalties priced but advisory (`registry-work-order-planting.ts:121-142`) |
| Guard paths fail safely (late planting, blight harvest, no cure, warm cellar) | source-verified | PARTIAL | late planting 0.7 void live; blight harvest downgrade live; no-cure/warm-cellar not modeled (F-03) |
| Fixed-seed 365-day potato run reaches terminal state | not verifiable | N/A | no dispatcher probe authorized; scripted driver has no potato path (`docs/reference/scripted-year-baseline.json`) |
| Technical support vs economic viability reported separately | source-verified | PASS | this document and README |

## Full trace

- **Public tool/action + exact schema.** Full surface planted→spray→fertilise→harvest→store_root_crop→sell_spot/sell_direct/sign_marketing_contract→settle; no single "potato season" tool. `get_observation`/`get_profit_levers` for planning.
- **Registration/availability predicate.** All tools uniquely registered (`registry.ts:432-441`), provider-visible (`:520`), phase/domain filtered (`:498`), schemas exported (`:586`), args validated/normalized at invoke (`tool-validation.ts:39`, `registry-types.ts:276`, `dispatcher.ts:798`).
- **Handler.** `invokeTool:798`/`invokeBatch:1557` route to handlers with idempotency, budget and rollback; work orders bound/queued (`registry-work-orders.ts#maybeActivateCropWorkOrder`).
- **Engine mutation.** Season state accumulates through `runTick:80` → `applyCropWorkOrderCompletion:1397`, nightly agronomy/storage/market passes, and sale ledger posts.
- **Scheduler/Night caller.** `CANONICAL_SYSTEM_ORDER:26-42` runs scheduler, agronomy, markets, finance, scoring, observation in fixed order; `runNightDomainPasses:583` covers owner-only farms.
- **Persisted state + invariants.** `state.inventory`, `field.fieldHistory`, `finance.cashCents`, `ledger`, `market.contracts`, `workOrders` all validated by `assertStateInvariants:89` on tick and persisted read.
- **Observation/alert.** `buildObservation:1669` projects fields, work orders, deadlines, opportunities, notices; enabling tools validated (`enabling-tool-integrity.ts#validateRegisteredToolReference`).
- **Ledger/NAV settlement.** `postLedgerEntry:132` for sales/shrink/charges; `scoreFarmRun:813` + `computeNav`/`forcedLiquidationNav` give dual-basis NAV; `reconcileNavBreakdown` keeps parts summing to whole.
- **Exact source symbols.** `engine/tick.ts#runTick#CANONICAL_SYSTEM_ORDER`, `engine/scoring.ts#scoreFarmRun#computeNav#forcedLiquidationNav#reconcileNavBreakdown`, `engine/ledger.ts#postLedgerEntry#assertLedgerBalanced`, `engine/state/invariants.ts#assertStateInvariants`, `runner/dispatcher.ts#invokeTool#invokeBatch`, `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#availableToolsForState#exportToolSchemas`.
- **Evidence class.** Source-verified spine; economic outcome not verifiable source-only; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Effective/Settled PASS for the spine. Observable PASS. Repeatable PARTIAL (rotation/plow advisory; no source-only season proof). F-02/F-03/F-07/F-08/F-09 touch profitability.

## Stage verdict

**Partially functional.** Invariants and NAV are durable; profitability and a complete second-cycle proof are not verifiable source-only, and several potato penalties remain advisory.
