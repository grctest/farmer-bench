# Stage 5 — Range premium

Design intent: `RANGE_EGG_PREMIUM_PCT` must be applied to eggs sold, not only scored on paper.

Current source: `RANGE_EGG_PREMIUM_PCT` is defined at `engine/grazing.ts:100` as `eggPremiumMultiplierFor('freerange') - 1` (a fixture-only value used at `:921`). The live sale pays the same 1.12 through `eggPremiumMultiplierFor` (`housing.ts:288`) via `eggHousingPremiumMultiplier` (`registry-livestock-sales.ts:240-254`, applied at `:981`). The prior "two authorities" finding is therefore **fixed**: one housing matrix is the authority for both.

Runtime probe: `RANGE_EGG_PREMIUM_PCT = 0.1200000000000001` and `eggPremiumMultiplierFor('freerange') = 1.12` agree. [runtime-probed]

Verdict: **works.** [source-verified + runtime-probed]
