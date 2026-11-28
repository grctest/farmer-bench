# Stage 1 — Orientation

Design intent: `lat.md/livestock.md`, `lat.md/marketing-channels.md` and `lat.md/community-welfare.md` require honey grade, buyer standing, capacity bands and sale terms before a sale.

Current source: the `credentials` observation slice (`observe-views.ts:995-1027`) publishes `honeySaleBlocked` (`:1012-1015`), `honeyGrade` with `grade`/`moisturePct`/`priceMultiplier` (`:1016-1023`) and `honeyBuyerPremiumPct` from `buyerStandingPremiumPct(band)` (`:1024-1026`). The `buyerStanding` slice publishes counterparties/fee bands (`:1041+`). Read tools `get_apiary_quality` (`registry/foundation.ts:136`) and `get_market_standing` exist. Capacity bands (`channelCapacityLb`/`saleableLb`) are **not** published in observation — part of F20-01.

Verdict: **partial.** Grade/standing/premium are observable; capacity is only discoverable by invoking the sale. Fix: publish `buyerBand`, `channelCapacityLb` and `saleableLb` in the credentials/standing slice. [source-verified]
