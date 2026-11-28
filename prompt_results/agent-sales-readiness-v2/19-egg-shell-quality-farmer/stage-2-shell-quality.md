# Stage 2 — Shell quality

Design intent: `eggShellQualityMultiplier` must change the payable egg price.

Current source: exported at `tools/livestock/registry-livestock-sales.ts:213-230`; it computes the bird-weighted average `shellQualityPct` of laying batches and returns `clamp(avg/100, 0.5, 1)`. Live caller at `:513` (`productId === 'eggs' ? eggShellQualityMultiplier(state) : 1`), feeding `eggHousingPremium` and the `baseRevenueCents` product at `:975-982`; the multiplier is echoed in the sale result at `:1249`.

Verdict: **works.** A broken-shell flock lowers real cash. [source-verified]
