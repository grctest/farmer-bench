# Stage 4 - Standing interaction

Do `directPremiumPct` / `directSalePriceCents` scale the grade-adjusted price by standing,
and is the combined price observable before settlement?

- Probe command (intended): `bun run farmbench smoke --seed 1`, sell the same florist_b
  lot to `florist_direct` at standing 70 and after standing rises, and compare
  `channelPremiumPct` and `revenueCents`; then settle a florist contract at both standings.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/direct-channels.ts#directPremiumPct` :92-99,
  `#directSalePriceCents` :101-113, `#clampStanding` :208-210.
- `src/farmbench/tools/registry/market-channels.ts` - standing read :959, channel price
  :1189-1192, grade settlement :1200-1229, standing write-back :1086-1118.
- `src/farmbench/engine/flower-enterprise.ts` florist-demand settlement :508-558 (no
  standing input).
- `src/farmbench/tools/registry/markets-specialty.ts:1363-1417` (specialty premium; no
  standing input).
- `src/farmbench/engine/apiary-quality.ts#buyerStandingPriceMultiplier` :483-495,
  `#buyerStanding` :497-520, internal caller :987; livestock bees caller
  `registry-livestock-bees-actions.ts:1665`.

## Verdict: advisory-only

Works on the direct-channel path:

- `channelPrice = directSalePriceCents(base, headlinePremium, standing)` scales the
  premium by `standing/100` (clamped 0..100), then `settledLotPriceCents` applies the
  florist grade haircut on top - so grade and standing both reach the settled bunch price.
- The standing used is the persisted `counterpartyStanding` (default 70), and the sale
  writes back `clampStanding(standing + directStandingDelta(...))`, so standing is live,
  observable via `get_market_standing`, and moved by delivery outcomes.
- The apiary multiplier analog is real and has live callers (honey sale), not dead code.

Broken / missing:

- The specialty florist contract premium does not read standing at all
  (`markets-specialty.ts:1363-1417`), and neither delivering nor missing a florist
  contract moves standing (only `applyDeliveryWindowMisses` moves it for haul bookings
  with quantity; see 62-F62-03). The florist-demand settlement in
  `flower-enterprise.ts:508-558` also ignores standing. So "grade haircuts interact with
  standing" holds only for `sell_direct`.

Fix: pass the buyer's standing into the florist contract settlement (premium scaled like
the direct channel), and move standing on delivery/miss.

Findings: F63-04.
