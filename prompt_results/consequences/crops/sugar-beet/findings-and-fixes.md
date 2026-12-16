# Findings and fixes — sugar beet

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (Medium) — A state-derived value factor above 1 raises payable above the booked lot value

- Where: `src/farmbench/engine/market-sale-paths.ts:681-708` (`stateFactor` branch), fed by `sugarBeetQuality` (`src/farmbench/engine/crop-quality.ts:323-354`).
- Caller chain: harvest mints the lot with a value from the root quality overlay; at sale, `settledLotPriceCents` computes `payable = round(basePrice × stateFactor)` when `stateDerivedValueFactor === true` and factor > 1, capped at 1.2, instead of `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`.
- Before/after: before sale, lot book value `V`; after sale, payable can be up to `1.2 × basePrice`, which may exceed `V`. The source comment says the book value is a cost basis and the factor is state-derived, so this is intentional, but it is the exact behavior the prompt asks to verify: a factor above 1 **can** lift cash.
- Risk: if the lot value already embedded the same sugar/tare quality premium, the factor double-counts it.
- Exact fix: either derive the lot value without the quality factor (so the factor is the only premium path) or clamp the payable to the booked lot value; add an assertion that `payable <= max(bookedValue, basePrice × 1.2)`.
- Negative regression: low-sugar/high-tare lot → factor < 1 → payable not above book.
- Positive regression: high-sugar/low-tare lot → factor > 1 → payable rises once, not twice.

## F2 (High) — Unharvested sugar beet writes no unharvested carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); separate plow table `PLOW_OBLIGATION_HISTORY_MARKERS:783-787`.
- Exact fix: add `sugar_beet` to the unharvested marker table or document the narrower intent.
- Negative regression: plant, never harvest, roll over, plant a successor → fitness `<1`.
- Positive regression: harvest, roll over → unharvested fitness `1`, plow marker present.

## F3 (Low) — Clamp protection is a flat fee

- Where: `protectClampLot` (`src/farmbench/engine/crop-quality.ts:2557`), `PROTECT_CLAMP_COST_CENTS` (`src/farmbench/tools/registry/storage.ts`).
- Status: paid-once bounded recovery; no defect found. No fix.
