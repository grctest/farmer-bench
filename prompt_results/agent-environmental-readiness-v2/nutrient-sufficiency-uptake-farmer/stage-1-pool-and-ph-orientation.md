# Stage 1 — Pool and pH orientation

The agent must see N/P/K pools and pH before deciding applications.

**Design intent:** `lat.md/crops.md#Nutrients and fertilizer` and `#Soil` document pool and pH quality; `lat.md/precision-agronomy.md#Variable rate` covers P and lime prescriptions; `lat.md/tool-domains.md#Schema fallbacks` requires enabling tools.

**What works (source-verified):** `get_nutrient_status` (`tools/registry/observability.ts:2333-2405`) now returns soil N/P/K, pH, lime status, stone load, compaction and a real `sufficiency.profile` from `nutrientUptakeProfile` (`nutrient-demand.ts:712-762`), including per-nutrient `uptakeFraction`, `betaPeakRelativeThermalTime`, `limitingNutrient`, `nutrientQuality` and `phQuality`. This resolves old H-1 and the pH-visibility part of old M-2.

**What is broken (source-verified, Low):** the tool still emits crude sufficiency strings — N defers to the MRTN tool, P `>=12 ? 'excessive' : 'adequate'`, K `>=90 ? 'excessive' : 'adequate'` (`observability.ts:2392-2398`) — using P/K runoff thresholds (`soil.ts:1250`) as adequacy cutoffs. Two conflicting sufficiency definitions now coexist (F-4).

**Verdict:** the real physiology profile is visible; legacy strings conflict.
