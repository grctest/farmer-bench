# Stage 4 — Premium field

Design intent: `BuyerStanding.premiumPct` should be read by a price calculation or explicitly marked derived-only.

Current source: the field is declared at `apiary-quality.ts:414` and populated at `:495-499` from `BUYER_BAND_PREMIUM_PCT[band]`. At sale, `registry-livestock-sales.ts:874-876` recomputes `buyerPremiumPct = buyerStandingPremiumPct(authoritativeBand)` and passes it to `buyerChannelGate` (`:881`); the persisted hive field is never read by a price path. Observation likewise recomputes from the band (`observe-views.ts:1024-1026`).

Verdict: **partial (F20-02, Medium).** The field is a derived mirror, not a dead number, but it is not the authority. Fix: read the persisted field with a table fallback, or rename it `derivedPremiumPct` and document it as observational in `lat.md/marketing-channels.md`. [source-verified]
