# Stage 1 — Orientation

Design intent: `lat.md/livestock.md` and `lat.md/community-welfare.md#Housing and pasture` require shell quality, housing tier and egg sale terms before marketing.

Current source: `shellQualityPct` is published by `tools/registry/poultry.ts:248` and alerted by `engine/poultry.ts:640-644` ("shell quality … eggs grade below top price"). However `buildObservation`'s sales slices (`observe-views.ts:602+`) carry no shell or housing multiplier — F19-02. The authoritative quote is available via `get_spot_quote` (`quotes.ts:109`) for lot-based sales.

Verdict: **partial.** Shell/housing data exist in tools but not in the sales observation. Fix: add an egg sale slice with `shellQualityMultiplier`, `housingTier`, `eggPremiumMultiplier` and `enablingTool: 'sell_product'`. [source-verified]
