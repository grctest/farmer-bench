# Stage 1 - Pool and pH orientation

Can the agent see soil N/P/K pools and pH before deciding what to apply?

**Status: works.** Three read tools expose the pools, and the fertilize action they point
at is registered.

## Source trace

1. `get_field_status` - `src/farmbench/tools/registry/observability.ts#getFieldStatus`.
   The field record returns `soil.texture`, `organicMatterPct`, `nitrogenKgHa`,
   `phosphorusKgHa`, `potassiumKgHa` and `ph` (each rounded to one decimal), plus
   `waterFilledPoreSpace`, drainage, weed risk and lime status.
2. `get_nutrient_status` - `observability.ts#getNutrientStatus` (the
   `get_nutrient_status` tool definition). It returns raw pools and pH, lime status,
   stone load, compaction, and per-nutrient sufficiency rows built by
   `src/farmbench/engine/nutrient-demand.ts#nutrientUptakeProfile`: uptake fraction,
   potential and actual kg/ha, beta peak timing, the Liebig-limiting nutrient, and
   `phQuality` from `src/farmbench/engine/soil.ts#phQualityFactor`.
3. `get_nitrogen_balance` - the same file. It reports the nitrate pool, today's
   mineralization and denitrification estimates from
   `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa` and
   `#dailyDenitrificationLossKgHa`, the WFPS gate, and the season
   `nitrogenProcessLedger`.
4. Enabling tool check: `get_nutrient_status` resolves `fertilise_field` through
   `validateRegisteredToolReference`, so the read names a real action rather than a
   dead hint.
5. Soil-test path (optional truth upgrade): `soil_test` ->
   `src/farmbench/engine/soil-test.ts#createSoilTestRecord` -> turnaround ->
   `#soilTestResultAvailable` -> `#soilTestNitrateCredit`; see
   `lat.md/precision-agronomy.md`.

## What the agent can do with it

- Read pools before choosing a product or rate; distinguish N, P and K limitation
  through `limitingNutrient`.
- See pH limitation separately from nutrient limitation because `phQuality` is a
  distinct field and `sufficiencyBand` reports `pH limited` when pH is the lower term.
- See the beta peak fraction, i.e. when the crop's demand is expected to concentrate.

## Gaps

- The sufficiency fraction in `get_nutrient_status` divides **cumulative realized
  uptake** by the **full-season potential** (`nutrientUptakeProfile` passes
  `actualUptakeKgHa` and the full `cropPotentialNutrientUptakeKgHa`). Early in the
  season the numerator is near zero by design, so every nutrient reads
  `deficient` even on a perfectly supplied field. The profile publishes
  `relativeThermalTime` but not the expected uptake to date, so an agent cannot tell
  "behind" from "on schedule". This is N-3 in `findings-and-fixes.md`.
- `get_field_status` rounds pH and pools to one decimal. That is adequate for
  decisions but hides the sub-0.1 pH drift that acidifying N causes
  (`src/farmbench/engine/soil.ts#acidificationPhDelta`); the unrounded read is
  available in `get_nutrient_status`, so this is a discoverability nit, not a
  blocker.

## Verdict

Exposed, reachable and truthful enough to decide. The early-season sufficiency band is
misleading and should be fixed before an unattended agent trusts it.
