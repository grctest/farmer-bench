# Option position — FarmBench entity audit

**Entity:** `option position` (Option, a purchased option with premium and exercise decision).
**Overall verdict:** **Partially functional** -> **Partially functional** (enhancement pass; verdict unchanged)
**Technical support:** Partially functional — catalog premium, engine-close exercise/settlement, Night auto-settlement, margin calls and balanced ledger postings are live. The open path accepts a caller-chosen expiry that feeds the premium, which is an economic exploit.
**Economic result:** **Not viable as verified** — the caller-expiry lever can pay a short position a premium larger than the contract's terms justify (OP-F1). Seed-42 profitability otherwise unevidenced.
**Runtime:** not re-probed.

**Enhancement pass:** 5 confirmed / 0 corrected / 0 invalidated / 2 new (all source-verified).

## Fixed evidence setup
- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**.
- Claims are **source-verified** unless labelled otherwise. No tests, check chain, provider, lat CLI or harness were run.

## Files
- [stage-1-3-terms-opening-pricing.md](stage-1-3-terms-opening-pricing.md)
- [stage-4-6-nightly-gates-standing.md](stage-4-6-nightly-gates-standing.md)
- [stage-7-9-observation-failure-repeatability.md](stage-7-9-observation-failure-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Shape (source-verified)
- Open: `open_option` (`tools/registry/advanced-systems.ts:702`) → `openOptionPosition` (`engine/options.ts:202`); premium `optionPremiumCentsPerUnit` (`options.ts:137`).
- Exercise/settle: `shouldExerciseOption`/`settleOptionPosition` (`options.ts:381,392`); cash conversion `optionSettlementCashFlowCents` (`options.ts:473`).
- Night: auto-settlement and margin calls in `financial-lifecycle.ts:59-180` and `market-system.ts:1864,1897`.
