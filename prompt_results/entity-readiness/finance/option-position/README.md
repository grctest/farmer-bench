# Option position — entity readiness audit

Prompt: `prompts/plan-prompt/finance-04-option-position.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog-only premium, engine-close marks, auto exercise/expiry, margin-call posting and balanced ledger are live; standing is attributed to the processor counterparty rather than an options broker, and there is no option-margin cure tool. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` · `#quoteOptionPremiumCents` · `#openOptionPosition` · `#shouldExerciseOption` · `#settleOptionPosition` · `#optionSettlementCashFlowCents` · `#optionMarginCallCents` · `#standingPriceFactor` · `src/farmbench/engine/financial-lifecycle.ts` · `src/farmbench/engine/market-system.ts#postOptionMarginCalls` · `src/farmbench/tools/registry/advanced-systems.ts` (`open_option`, `get_options`).
