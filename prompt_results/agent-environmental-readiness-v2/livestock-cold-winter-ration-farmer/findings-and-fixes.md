# Findings and fixes — livestock cold winter ration

Severity: **H** = high, **M** = medium, **L** = low. All findings **source-verified**; **no runtime probe** (`bun` unavailable).

## H1 — Confined housing silently assumes heated water

**Evidence:** `src/farmbench/engine/grazing.ts:470` sets `heated = input.housing === 'confined'`; `winterRationForHousing` then reports `frozenWaterFraction = 0` and `iceBreakingHoursPerDay = 0` for every confined herd. `waterFreezeFraction` returns 0 for heated (`livestock-reserves.ts:100-105`), and the tick's own freeze check uses the separately purchased `herd.waterQuality?.heated || heatedTroughs.includes(id)` (`livestock-tick.ts:886`, water-ops seam). The ration read and the settlement disagree.
**Fix:** make `winterRationForHousing` accept `waterHeated: boolean` sourced from the water-ops seam (`herd.waterQuality?.heated` / `extendedSystems.waterOps.heatedTroughs`), defaulting to **false**; update `get_winter_ration` (`registry/field-work.ts:1336-1342`) to pass it.

## H2 — `get_herd_status` is regime-blind

**Evidence:** `src/farmbench/tools/registry/foundation.ts:219-225` uses `dailyWeather(seed, day)`; tick uses `weatherForRunDay({ climate, ... })` (`livestock.ts:379-386`). A cool regime changes tMin by −3 °C, so the agent's cold warning and the live cold band diverge.
**Fix:** share one `herdWeatherFor(state, context)` helper returning `weatherForRunDay` with the persisted regime; call it from `foundation.ts:219` and `observe-views.ts`.

## M3 — Bedding-dry window mismatch (2 days vs 7)

**Evidence:** `foundation.ts:444-447,455-460` uses `<= 2` days; engine uses `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`) and observation uses the same 7 (`observe-views.ts:2154-2157`).
**Fix:** import `BEDDING_DRY_DAYS` in `foundation.ts` and replace the literal 2.

## M4 — Cold uplift unreachable outside the winter season

**Evidence:** `livestock-tick.ts:992-1046` nests both the stored-ration path and the `tMinC < 0` uplift fallback under `if (winterActive ...)`, where `winterActive = !isPastureGrowingSeason(day)` (`:984-988`). A freeze during the growing season gets no uplift, contradicting the inline comment at `:978-982`.
**Fix:** move the `else if (tMinC < 0)` uplift branch outside the `winterActive` guard so it applies on any freezing day.

## M5 — Wind-chill shelter relief uses duplicated literals

**Evidence:** wind cut factors barn 0.1 / shelter 0.35 / windbreak 0.6 are hard-coded in `livestock-tick.ts:209-216` while `shelterThermalRelief` (`livestock-ration.ts:963-1004`) publishes cold factors 0.1/0.35/0.6. They agree today but are two authorities.
**Fix:** call `shelterThermalRelief(herd.shelterKind).coldFactor` in `thermalReserveForHerd` instead of the inline switch.

## L6 — Cover-days infinity sentinel not surfaced by all reads

**Evidence:** `reserveCoverageDays` returns `Infinity` (`livestock-reserves.ts:282`), mapped to 999 by `UNBOUNDED_DAYS_SENTINEL` per `lat.md/nutrient-herd-detail#Reserves and mortality`; `reserveQualityReport` calls `roundDays` (`:344`) without an explicit sentinel note.
**Fix:** have `reserveQualityReport` emit the documented sentinel and an `unbounded: true` flag so agents do not read 999 as literal days.

## Non-findings (verified correct)

- Prompt-cited symbols all exist: `RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT`, `winterRationForHousing`, `WINTER_BEDDING_MULTIPLIER` in `grazing.ts`; `coldStressIndex`, `stressIsDangerous` in `livestock-depth.ts`; `reserveCoverageDays`, `dailyMortality` in `livestock-reserves.ts`; `thermalReserveForHerd` in `livestock-tick.ts` (note: **private**, not exported — fix the prompt citation if needed).
- `get_winter_ration`, `move_herd` and `manage_water_ops` are registered tools with enabling hints.
- No runtime probe was claimed or performed.
