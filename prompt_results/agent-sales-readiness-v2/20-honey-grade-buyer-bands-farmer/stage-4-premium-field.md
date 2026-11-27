# Stage 4 — Premium field

The v1 Critical finding — `BuyerStanding.premiumPct` computed then discarded — is fixed. The field is now read through the gate. A sibling field, `inspectionFrequency`, remains unread.

## What works

- `BuyerStanding.premiumPct` is computed at `apiary-quality.ts:495` from the canonical `BUYER_BAND_PREMIUM_PCT` table (`:423-429`) and stored on hive state (`registry-apiary-harvest.ts:271`, `tools/registry/foundation.ts:565`).
- `buyerChannelGate` accepts an optional `premiumPct` (`apiary-quality.ts:817`) and passes it to `buyerStandingPriceMultiplier(input.band, input.premiumPct)` at `:837`; the sale calls the gate at `registry-livestock-sales.ts:634` and applies `honeyGate.priceMultiplier` to `baseRevenueCents` at `:707`. So the premium reaches cash. [[lat.md/enterprise-economics#Apiary quality]]
- `buyerStandingPremiumPct(band)` (`apiary-quality.ts:433`) and `buyerStandingPriceMultiplier` (`:443`) are single-source from the same table, so the sale's band-derived premium (`:632`) agrees with the stored field.

## What is broken or missing for an AI agent

- The sale re-derives the premium from the band (`buyerStandingPremiumPct(authoritativeBand)`, `:632`) rather than reading each hive's stored `.premiumPct`; the field is read by the gate, but only through a value supplied at the call site. A divergence between stored field and band would be silently ignored.
- **`inspectionFrequency` is computed at `apiary-quality.ts:500` but has no production reader** — the only other occurrence is an optional field in `specialty-contracts.ts:89`. It is a published-but-inert field (F-03).
- `priceMultiplier` is clamped to [0.5, 1.5] (`:447-450`), so a suspended-band −15% premium is floored at 0.85; combined with the hard suspend gate the premium never matters for suspended sellers.

## How to fix

Pass each hive's stored `.premiumPct` into the gate (worst-case) instead of re-deriving from the band, and either wire `inspectionFrequency` into an inspection schedule/notice or remove it from the published interface.

## Evidence

- `src/farmbench/engine/apiary-quality.ts:411-415,423-450,457-505,813-840`; `tools/livestock/registry-livestock-sales.ts:632-640,708`; `tools/livestock/registry-apiary-harvest.ts:271`; `engine/specialty-contracts.ts:89`.
- Caller enumeration for `inspectionFrequency`: only `apiary-quality.ts:415,500` and `specialty-contracts.ts:89` (type declaration).
- Probe unavailable (F-08); finding is source-verified. [[lat.md/marketing-channels#Direct channels]]
