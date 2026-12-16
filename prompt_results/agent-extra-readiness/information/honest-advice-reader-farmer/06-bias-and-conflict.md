# Stage 6 — Bias and conflict

Question: do the bias/conflict/quality helpers only adjust opinion, or do they leak a ground-truth value?

## What works

- `src/farmbench/engine/info-network.ts#adviceBiasScore` is `clamp(accuracy - bias, 0, 1)`; `#adviceConflictDiscount` is `0.9` for input-selling sources and `1` otherwise; `#adviceQualityMultiplier` folds them into a 0.15..1 fidelity multiplier (source-verified).
- The multiplier is consumed as a fidelity term in `info-advice.ts` (line ~566) and in `src/farmbench/engine/quote.ts` (dealer quote fidelity, line ~73). It never adds or subtracts a value to/from the reported number.
- Bias enters `adviceObservation` as a multiplicative shift `truth*(1+bias)`; that is an opinion distortion, not a disclosure.

## What is broken or missing

- Nothing in these three helpers. Note that because `bias` is published and applied multiplicatively, a high-accuracy source's value is already within ~`spread` of `truth/(1+bias)`; this is the intended uncertainty and is bounded by the band. It becomes exact only through the shared-noise path in Stage 5.

## Evidence

- Source-verified: `info-network.ts` lines 470–498; call sites `info-advice.ts` line 566 and `quote.ts` line 73.
