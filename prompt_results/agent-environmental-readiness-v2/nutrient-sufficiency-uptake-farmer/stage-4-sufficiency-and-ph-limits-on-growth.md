# Stage 4 — Sufficiency and pH limits on growth

Suboptimal pools or pH must really reduce growth and yield.

**Design intent:** `lat.md/crops.md#Soil` lists `nutrientSufficiency` and `phQualityFactor` as growth limits; `lat.md/crops.md#Yield and harvest` defines settlement.

**What works (source-verified):** `phQualityFactor` (`soil.ts`) is applied at `agronomy.ts:1510`; Liebig `min` over N/P/K gates daily quality (`crop-nutrients.ts:303-319`); `nutrientUptakeProfile` (`nutrient-demand.ts:758-760`) reports `nutrientQuality` (= min uptake fraction) and `phQuality`, and `get_nutrient_status` publishes them (`observability.ts:2392-2399`). Growth and yield are genuinely capped.

**What is broken (source-verified, Low):** the legacy strings at `observability.ts:2395-2397` still present a second sufficiency definition (F-4), so an agent may act on `'adequate'`/`'excessive'` strings rather than the profile's Liebig min.

**Verdict:** physiology caps growth for real; conflicting strings remain.
