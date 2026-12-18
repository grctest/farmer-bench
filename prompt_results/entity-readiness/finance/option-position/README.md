# Option position — entity readiness audit

Prompt: `prompts/plan-prompt/finance-04-option-position.md`. Audit date: 2026-12-18. Re-derived from current `src/` and `lat.md/` only; prior report files in this folder were read as historical leads, not as status evidence.

Operator constraints honoured: no `bun test` / check chain, no live model provider, no fixed-seed dispatcher probe (no operator authorization), no source/doc/config edits. All claims are **source-verified** unless labelled otherwise.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog-derived premium with a floor and default volatility 20, engine-close marks, caller-forged prices/exercises ignored, unique ids, once-only settlement and nightly auto-settlement/margin posting with a balanced ledger are live. Gaps: standing is attributed to the meat processor rather than an options counterparty; an option opened after its listed expiry rolls past the 365-day horizon; the published contract size is dead; the margin call has no cure tool; `expiresYearIndex`/`expiresDay` are not in the provider schema. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. Source arithmetic gives the premium floor (e.g. corn strike 500c → 20c/bu, 5,000 bu → 100,000c) and a 1 bp exchange fee per side, but realized P&L depends on seeded market closes and was not probed. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime **not re-probed**; committed artifacts are not treated as proof of today's behavior.

## Stage verdicts

| Stage | Verdict | Evidence class |
|---|---|---|
| 1 Identity and terms | Partially functional | source-verified |
| 2 Opening and eligibility | Fully functional | source-verified |
| 3 Pricing and settlement math | Fully functional | source-verified |
| 4 Nightly life and deadlines | Partially functional | source-verified |
| 5 Cross-instrument gates | Fully functional (not applicable to a cash-settled position) | source-verified |
| 6 Reputation and standing | Partially functional | source-verified |
| 7 Observation and alerts | Fully functional | source-verified |
| 8 Failure modes and recovery | Partially functional | source-verified |
| 9 Profit, invariants and repeatability | Not verifiable | source-verified (structure) |

## Findings

Critical 0 · High 0 · Medium 2 · Low 4. See [findings-and-fixes.md](findings-and-fixes.md), including the "Resolved since prior audit" subsection (OP-01–OP-05 cross-check).

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/options.ts#optionCatalogPremiumCentsPerUnit` · `#quoteOptionPremiumCents` · `#standingPriceFactor` · `#openOptionPosition` · `#shouldExerciseOption` · `#settleOptionPosition` · `#optionSettlementCashFlowCents` · `#optionMarginCallCents` · `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` · `src/farmbench/engine/market-system.ts#markOptionsToMarket` · `#postOptionMarginCalls` · `#nightlyPositionMarks` · `src/farmbench/tools/registry/advanced-systems.ts` (`open_option`, `settle_option`, `get_options`) · `src/farmbench/tools/registry/quotes.ts#getOptionContracts` · `src/farmbench/engine/reputation.ts#COUNTERPARTY` · `#recordDefaultReputation` · `src/farmbench/engine/lender.ts#lienSaleGuard` · `#COVENANT_THRESHOLDS` · `src/farmbench/engine/observe-alerts.ts#namedDeadlines` · `src/farmbench/engine/state/invariants-advanced-systems.ts#assertOptionsPosition`.
