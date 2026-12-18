# Stage 1 - Soil N pool orientation

## What works (source-verified)

- `get_field_status` (`src/farmbench/tools/registry/observability.ts`
  ~589-674) publishes soil texture, organic matter, total N/P/K and pH, live
  water-filled pore space, the trafficability reason, the drainage record
  (tile installed/condition, effective mm/day, outlet state), and the realized
  rain accumulators `rainMmLast24h` / `rainMmLast48h` / `seasonPrecipMm`.
  Those accumulators are advanced once a day at Night
  (`agronomy.ts` ~1564-1566 via `weather.ts#nextFieldRainAccumulator`
  ~150-169), so they are a real, not per-tick, history.
- `get_nutrient_status` (observability.ts ~2565-2653) publishes N/P/K pools,
  pH and lime status, sufficiency rows with the limiting nutrient, and an
  `enablingTool` of `fertilise_field`.
- `get_nitrogen_balance` (observability.ts ~2655-2728) publishes the nitrate
  pool, WFPS, today's projected mineralization/denitrification/leaching, the
  nitrogen process ledger, `anaerobicGateOpen`, and an `enablingTool` of
  `get_nutrient_status`.
- The field observation carries the full mineral-N picture:
  `soilNitrateKgHa`, `soilAmmoniumKgHa`, `activeOrganicNKgHa`,
  `waterFilledPoreSpace`, `leachingKgHa` and `nitrogenProcessFlux`
  (`src/farmbench/engine/observe-views.ts` ~3428-3430, ~3658-3695;
  `observe.ts` ~1111-1113, ~1165, ~1345-1349).
- Soil-test nitrate credits settle once per test record, nightly from
  `settleStripTrialsNight` (`soil-test.ts#settleSoilTestNitrateCredits`
  ~528-573, `strip-trials.ts` ~329-335), capped by the gap to the measured
  nitrate, so a lab result can raise but not invent the pool.
- `SOIL_NITROGEN_BASELINES` (`soil.ts` ~103-146) seeds per-texture nitrate,
  ammonium, active organic N, bulk density and saturation, and `createSoil`
  (~191-217) keeps `nitrogenKgHa = nitrate + ammonium`.

## Gaps for an agent

- No single read gives the mineral-N split: `get_field_status` and
  `get_nutrient_status` publish only total N, while the split lives on
  `get_nitrogen_balance` and the field observation. The balance tool is
  surfaced only by a low-severity alert (`nutrient:status:<field>`,
  `observe-alerts.ts` ~1262-1274). (F11)
- `anaerobicGateOpen` is computed with a hardcoded `wfps > 0.6`
  (observability.ts ~2721) while settlement starts anaerobic loss at
  `DENITRIFICATION_ONSET_WFPS = 0.5` (`soil.ts` ~455). (F4)
- No read exposes pre-drain WFPS or the expected loss for the next tick, so
  orientation is after-the-fact. (F8)
- The `season*` ledger fields are run-to-date and never reset, so a
  multi-year agent cannot read a single season. (F12)

## Verdict

**Exposed and functional**: mineral N, saturation state, drainage state and
process fluxes are all readable. The split is scattered across three tools and
one gate boolean disagrees with settlement.
