# Stage 3 — Shock record — supply-shock-pricing farmer

**Status: WORKS; one descriptive field is inert.**

## What works
- `createSupplyShockRecord` (`engine/supply-shocks.ts:21-70`) produces a category-specific active record with seeded duration inside the catalog band, `priceMultiplier`, `rationingPct`, `severity`, `substitutes` and optional `affectedProductIds`. (**source-verified**)
- `expireSupplyShocks` / `activeSupplyShocks` (`:73-105`) retire records by their own end date so a past shortage cannot keep taxing quotes. (**source-verified**)
- Probe (seed 1, fertilizer definition): `expires day 57; severity 0.6; multiplier 1.8; rationing 75; substitutes [manure]`. (**runtime-probed**)

## Broken / missing
- `severity` is persisted but never read by `supplyShockPriceMultiplier` or `supplyShockRationingPct`; those use only `price_multiplier` and `rationing_pct` from the definition. Magnitude is descriptive, not causal. (**source-verified**)
- Substitute recovery can erase the headline rationing cap (see stage 5), so the record's `rationingPct` overstates the realized shortage. (**runtime-probed**)

## Fix
- Fold `severity` into the multiplier/rationing derivation, or label it explicitly descriptive in the observation payload.
- Publish pre-recovery availability alongside `rationingPct` so the notice names the real shortfall.

## Evidence
- `engine/supply-shocks.ts#createSupplyShockRecord`, `#supplyShockExpired`, `#activeSupplyShocks`; live caller `#advanceSupplyShocks` at `:289-305`.
- Design anchor: `lat.md/events-markets.md#Markets and risks#Supply shocks and competitors`.
