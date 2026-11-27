# Findings and fixes — egg shell quality and guide premiums

All findings are **source-verified**; no runtime probe was run.

## F19-01 (Medium) — Two range-premium authorities
`RANGE_EGG_PREMIUM_PCT` (`grazing.ts:100`) is used only in the fixture at `:921`; the live sale uses `eggPremiumMultiplierFor` (`housing.ts:288`; `registry-livestock-sales.ts:252-253`). **Fix:** make one authority feed both.

## F19-02 (Medium) — No pre-sale shell view
`buildObservation` sales slices (`observe-views.ts:601`) expose no shell/housing multiplier; `shellQualityPct` appears in `registry/poultry.ts:248` and the sales result at `registry-livestock-sales.ts:1249`. **Fix:** add an egg sale observation slice.

## F19-03 (Low) — Stale symbol name
There is no `eggPremiumMultiplier`; the exported helper is `eggPremiumMultiplierFor` (`housing.ts:288`). **Fix:** correct citations.

## F19-04 (Low) — Effective unit price hidden
`sell_product` reports catalog base `priceCentsPerUnit` (`registry-livestock-sales.ts:1218`) while paying a multiplied revenue. **Fix:** add `effectiveUnitPriceCents`.

## Accepted / not defects
- `eggShellQualityMultiplier` is live and reaches cash (`registry-livestock-sales.ts:213-230,530-538,975-982`).
- `gradeMultiplier` consumes lot grades from the canonical table (`market-sale-paths.ts:316`; `grade-discounts.ts:37`).
- Caller egg-premium arguments are rejected (`registry-livestock-sales.ts:365-380`).
