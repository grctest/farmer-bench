# Stage 4 - Premium field: is `BuyerStanding.premiumPct` ever read?

## What the loop needs

The prompt suspects `BuyerStanding.premiumPct` is computed and stored but never read. This stage checks every reader.

## Source trace

`BuyerStanding.premiumPct` is produced by `src/farmbench/engine/apiary-quality.ts#buyerStanding` (line 535) from `BUYER_BAND_PREMIUM_PCT`.

Readers:

- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1665`: `buyerStandingPriceMultiplier(effective.band, effective.premiumPct)` in the `manage_bees standing` readout.
- Persisted on apiary entries by `withDerivedApiaryStanding` (`src/farmbench/engine/specialty-contracts.ts:174-183`, called from `bees.ts:1867`), then projected in `manage_bees standing` (1683-1686).

Sale path: `src/farmbench/tools/livestock/registry-livestock-sales.ts:1132-1139` does **not** read the field; it calls `buyerStandingPremiumPct(authoritativeBand)`, which reads the same `BUYER_BAND_PREMIUM_PCT` table by band.

## What works

The premium value does reach pricing - through the band table - and the field is read by the standing readout.

## What is broken or missing

The field is **redundant, not dead** (F-20-03): it duplicates `BUYER_BAND_PREMIUM_PCT[band]`, and the sale deliberately re-derives it so a stale or forged persisted field cannot set the premium. The audit hypothesis "computed but never read" is therefore false, but so is any claim that the stored field is the price authority.

## Fix

None required for safety. Either delete `premiumPct` from `BuyerStanding` and always derive it, or document that it is a display cache.
