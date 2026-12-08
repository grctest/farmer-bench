# Advisor-standing farmer audit

Narrow lens: whether a published advisor standing band is a live trust signal that changes advice weighting without leaking hidden truth.

## Overall verdict

**Partially functional.** The standing band is computed and published, and the advice payload never leaks hidden `truth`. But the standing weight is **display-only**: `advisorAdvice` computes `standingWeight` and writes it into the payload text (`appliedWeighting`), yet no advice source, fidelity multiplier, ordering, work order or price path reads it. Standing is not a live weighting signal. `get_info_network` also surfaces neither the band nor the advice, and advisor standing is disjoint from counterparty reputation / `reputationPriceMultiplier`.

## Technical vs economic result

- Technical: standing contract and truth guard work; advice-weighting and reputation-link stages do not.
- Economic: a standing change cannot move cash, NAV or a `plant_field`/`spray_field` decision through advice. The only economic path is the reverse (cash/debt drive the band). No profitability claim is made; the fixed scripted reference year is unprofitable on seeds 1-3 per `README.md:3`.

## Documents

- [stage-1-standing-contract.md](./stage-1-standing-contract.md) - `standingRating` band computation.
- [stage-2-advice-shaping.md](./stage-2-advice-shaping.md) - `advisorAdvice` weighting.
- [stage-3-tool-surface.md](./stage-3-tool-surface.md) - `get_advice` / `get_info_network` / `get_standing`.
- [stage-4-weighting-change.md](./stage-4-weighting-change.md) - does a band change change weighting?
- [stage-5-truth-guard.md](./stage-5-truth-guard.md) - hidden `truth` never published.
- [stage-6-reputation-link.md](./stage-6-reputation-link.md) - standing vs `reputationPriceMultiplier`.
- [stage-7-decision.md](./stage-7-decision.md) - advice to a real work order.
- [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) - cash/state settlement.
- [findings-and-fixes.md](./findings-and-fixes.md) - ranked findings and exact fixes.
- [verification.md](./verification.md) - what was and was not verified.

## Stale assumption recorded

The brief's suspected seam "`advisorAdvice` has no non-test caller" is no longer true: it is called at `src/farmbench/tools/registry/info-advice.ts:383`. The dead seam that *does* remain is the unused weight, not the function.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**
(unchanged; all four findings re-verified, AS-1's proposed fix direction corrected, one new Low
added: `advisorAdvice` accepts a caller-supplied standing band). Counts:
**4 confirmed / 0 corrected / 0 invalidated / 1 new**. Runtime not re-probed; see
`verification.md`.
