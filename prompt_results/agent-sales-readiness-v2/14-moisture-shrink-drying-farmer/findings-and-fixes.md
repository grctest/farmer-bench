# Findings and fixes — moisture, shrink and drying

All findings are **source-verified**; no runtime probe was run.

## F14-01 (High) — Published moisture discount never reaches cash
`moistureDiscountCents` (`src/farmbench/engine/harvest.ts:193-216`) has one caller, `moistureSettlementPreview` (`:702`), which feeds observation (`observe-views.ts:669`) and a logistics preview (`logistics.ts:1983`). No settlement function calls it. Cash wet-grain dockage comes from buyer terms (`elevator.ts:495,604`; `markets-tool-sell-spot.ts:390-393,448-478`). **Fix:** label the helper advisory in docs/observation and rename its output field, or route it into a documented preview-only receipt.

## F14-02 (Medium) — Drydown projection is advisory
`drydownMoisture` (`harvest.ts:148`) is consumed only at `:707`; no sale calculation uses it. **Fix:** expose a settlement-based companion projection instead of implying the field-drydown curve is payable.

## F14-03 (Medium) — Stale symbol location
`grainGradeAfterDrying` is defined at `src/farmbench/engine/crop-quality.ts:1836`; `drying.ts:10` merely imports it and calls it at `:476,1294`. **Fix:** cite `crop-quality.ts#grainGradeAfterDrying` in prompts/docs.

## F14-04 (Low) — Seller price arg advertised then rejected
`input-schema-fallbacks.json` lists `priceCents` for `sell_spot`, but `markets-tool-sell-spot.ts:187-199` rejects caller pricing with `CALLER_PRICING_IGNORED`. **Fix:** remove the key from the fallback set or mark it always-ignored in the tool description.

## Accepted / not defects
- Shrink and drying fees are real cash and ledger lines (`markets.ts:857-910`); the "notice-only fee" suspicion is false.
- Drying regrades a sellable lot and therefore changes the payable haircut (`crop-quality.ts:1836-1854`, `grade-discounts.ts:29,38`).
- Caller prices are rejected and the engine quote is authoritative (`markets-tool-sell-spot.ts:187-199,522-557`; `markets.ts:838-856`).
