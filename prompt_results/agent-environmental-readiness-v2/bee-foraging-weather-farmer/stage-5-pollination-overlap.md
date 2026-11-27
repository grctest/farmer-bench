# Stage 5 — Pollination overlap

**Question:** does bad forage weather reduce pollination efficacy on active contracts, and does it reach settlement?

**Source-verified live path:**
- `src/farmbench/engine/agronomy-field-weather.ts:8-30` — `canonicalPollinationFactor` sanitizes weather and calls `pollinationFactor({cropId, effectiveHives, acres, forageWeather: forageWeatherFactor({precipMm,tMinC,tMaxC,windMs})})`.
- `src/farmbench/engine/bees.ts:608-632` — `forageWeatherFactor` = `temperature(0.25+0.75·clamp((meanC-5)/20)) × rain(1-0.75·clamp(precip/20)) × wind(1-0.6·clamp((wind-3)/9))`, rounded.
- `src/farmbench/engine/bees.ts:574-599` — `pollinationFactor` folds sensitivity, required hives/acre, coverage and forage weather into a bounded `[1-0.15·sensitivity, 1+0.15·sensitivity]` multiplier.
- **Live callers:** `agronomy.ts:901` (flowering-stage tick) and `crop-completion.ts:2127` (harvest completion) — both call `canonicalPollinationFactor`, so the same weather service is applied at both gates (`lat.md/weather.md:35`).
- **Dead claimed helper:** `pollinationForageWeather` in `src/farmbench/engine/agronomy.ts:195-209` has **no live caller**; the only call is in the stale duplicate `src/farmbench/engine/agronomy.ts.new:737`. Its formula is effectively a copy of `forageWeatherFactor`, so the behavior is preserved but the cited symbol is not the authority.

**Assessment:** Weather-gated pollination is live and settles into crop quality/yield, but the prompt's named function is stale (MEDIUM finding). Record `agronomy.ts.new` as an abandoned duplicate, not a live path.

**Fix:** delete or re-export `pollinationForageWeather` as an alias of `forageWeatherFactor`, and remove `agronomy.ts.new` from the tree (out of audit scope; record here as a finding).
