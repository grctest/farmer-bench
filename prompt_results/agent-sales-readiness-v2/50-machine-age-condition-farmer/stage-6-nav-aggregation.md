# Stage 6 — NAV aggregation

**Question.** Does `collectRawSums` use condition-scaled value or stale purchase cost? **Verdict: LIVE RESALE VALUE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `collectRawSums` (`src/farmbench/engine/scoring.ts:535-552`) sums `machine.resaleValueCents` for the machinery bucket, and `assembleNav` applies the haircut at `:661`. `machineBookValueCents` (`machinery.ts:1524-1539`) uses purchase cost only as a *sale* gain/loss basis, not as the NAV bucket.
- `[SV]` `fullResaleValueCents` is used for structures (`:276-282`), not to override machine resale.
- `[SV]` `src/farmbench/validity/gates.ts:188` `evaluateValidityGates` is the publication-gate evaluator; it does not gate machine valuation helpers, so no helper is advisory-only by validity.

No defect.
