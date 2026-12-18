# Stage 3 - Flight gating

## What works (source-verified)

- `apiary-quality.ts#forageIndex` is a bounded 0..1 product of temperature
  score (0.2 outside 12-35 C, 1 inside 18-32 C, 0.65 in the shoulder bands),
  wind score (full to 4 m/s, then -0.12/m/s to a 0.2 floor), rain score (1 dry,
  0 at 5 mm), frost penalty (0.7 below 2 C), bloom factor (1 bloom /
  `FORAGE_DEARTH_FLOOR` 0.3 dearth), smoke and drought factors.
- The bands are exported constants consumed by the index, documented in
  `lat.md/enterprise-economics.md#Apiary quality`, and the index validates all
  numeric inputs.
- The index is consumed by the colony tick (`bees.ts#createApiarySystem`
  1281-1289), the contract settlement (1766-1774), the observation
  (`observe-views.ts`) and `get_apiary_quality`; `canonicalPollinationFactor`
  is the live pollination gate.
- F32-01 (flat Jan-based bloom months) is **resolved**: bloom windows convert
  through `runDayFromCalendarDate` on the March-start year.

## Gaps for an agent

- **Medium - BEE-03:** three curves price the same day differently:
  `forageIndex` (bands, frost, bloom, smoke, drought), `forageWeatherFactor`
  (mean-temp curve with no upper heat limit, no frost/bloom/smoke) and a private
  copy in `agronomy.ts#pollinationForageGrade` that only dead helpers reach.
- **Medium - BEE-15:** unseamed colonies treat the whole catalog season as
  bloom, so the wildflower calendar and dearth floor never apply to them.
- **Low - BEE-18:** `FORAGE_MIN_BLOOM_TEMP_C` is not a minimum (0.2 floor
  below it); the 18 C optimal lower bound is an unnamed literal; the driving-rain
  early return is redundant; the code comment says 38 C while the constant is 35
  and `realism/husbandry.json` says 38.
- **Low - BEE-17:** the tick hard-codes drought severities instead of
  `water-rights.ts#droughtSeverityForState`, so a regime-only drought is 0.6 in
  the tick and 0 in the readouts.

## Verdict

**Functional**: flyable and non-flyable days are distinguished for real, but
the gate is not one model and is not explained to the agent.
