# Stage 4 — Standing interaction

Intent: `directPremiumPct`/`directSalePriceCents` must scale the grade-adjusted bunch price by standing, clamped into 0..100 (`lat.md/marketing-channels#Direct channels`, `lat.md/community-welfare#Counterparty reputation`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `directPremiumPct`/`directSalePriceCents`/`clampStanding` (`engine/direct-channels.ts:92-112,208-210`), `buyerStandingPriceMultiplier`/`buyerStanding` (`engine/apiary-quality.ts:443,457`), live callers from the caller map (`market-channels.ts:928`; `apiary-quality.ts:891`; `observe-views.ts:858`).

- `directPremiumPct` scales the headline premium by `standing/100` clamped to 0..100 (`direct-channels.ts:96-97`); `directSalePriceCents` rounds `base × (1 + premium/100)` (`:101-112`).
- Live chain for a direct bunch sale: `getBuyerStanding(state, channelId).score` (`market-channels.ts:728-729`) → `channelPremiumPct(channel.price_premium_pct)` → `directSalePriceCents` (`:928-932`) → `settledLotPriceCents` (`:933-944`), where the grade haircut is applied. The combined price is returned in the tool response.
- `buyerStandingPriceMultiplier` has only two callers: the honey sale path (`apiary-quality.ts:891`) and a read-only observation (`observe-views.ts:858`). It is **not** the florist standing-to-price path (F-02, citation drift).

**Verdict:** `works` for standing-scaled bunch price via `directSalePriceCents`; the prompt-cited `buyerStandingPriceMultiplier` is `advisory-only` on this lens.

**Findings:** F-02.
