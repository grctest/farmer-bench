# Stage 4 — Premium field

**Question:** inspect `BuyerStanding.premiumPct`; is it ever read by a price
calculation, or only computed and stored?

## What the source shows

- `src/farmbench/engine/apiary-quality.ts#BuyerStanding` declares
  `premiumPct`, set by `buyerStanding` from `BUYER_BAND_PREMIUM_PCT[band]`.
- Readers: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`
  (line ~1666) passes `effective.premiumPct` into
  `buyerStandingPriceMultiplier(effective.band, effective.premiumPct)` for the
  apiary standing readout.
- The honey sale path does **not** read the persisted field: it calls
  `buyerStandingPremiumPct(authoritativeBand)` and passes that to
  `buyerChannelGate({ band, premiumPct })`.

## Verdict

**Gap (F1, Low).** The field is not dead (one readout reads it), but the settlement
re-derives the premium from the band. Since both come from the same table and the
sale uses the authoritative band, they agree by construction; a disagreement is
possible only if persisted state carries a stale band/premium pair (e.g., after a
table change or forged state), in which case the sale silently uses the band.

## Fix

Either drop `premiumPct` from `BuyerStanding` and expose `buyerStandingPremiumPct(band)`
everywhere, or have the sale read the persisted field after recomputing the band
and refuse if they disagree; add an invariant that `premiumPct ===
BUYER_BAND_PREMIUM_PCT[band]`.

## Evidence

Source-verified: `engine/apiary-quality.ts#BuyerStanding`, `#buyerStanding`,
`#BUYER_BAND_PREMIUM_PCT`; `tools/livestock/registry-livestock-sales.ts`;
`tools/livestock/registry-livestock-bees-actions.ts`.
