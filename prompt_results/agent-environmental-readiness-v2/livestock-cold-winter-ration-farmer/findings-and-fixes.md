# Findings and fixes — livestock cold-winter ration farmer (renewed analysis, 2026-11-30 current-source trace)

Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: cold snaps, wind-chill, winter housing/rations and reserve mortality.

## Current findings

### F1 — High [S] Confined housing still assumes heated water in the ration read
`winterRationForHousing` (`grazing.ts:467-471`) now accepts an optional `waterHeated` input but defaults `heated = input.waterHeated ?? (housing === 'confined')`, reporting `frozenWaterFraction = 0` for a confined herd; `get_winter_ration` (`tools/registry/field-work.ts:1594-1602`) does not pass it, while settlement reads `herd.waterQuality?.heated || heatedTroughs` (`livestock-tick.ts:886`). **Fix:** source `waterHeated` from the herd/water-ops seams in `get_winter_ration` and default it to false. **Positive regression:** an unheated confined herd reports a non-zero frozen-water fraction matching settlement. **Negative regression:** a heated trough reports zero frozen fraction in both paths.

### F2 — Medium [S] `get_herd_status` bedding window contradicts the engine
`tools/registry/foundation.ts:487,499` treats bedding dry for `<= 2` days, while `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`, `observe-views.ts:1933`). A 5-day-old bed reads dry in the tool while `herdDiscipline` already charges cold-wet losses. **Fix:** import `BEDDING_DRY_DAYS` into `foundation.ts` and add a three-surface agreement test. **Positive regression:** a 5-day-old bed is reported wet by tool, observation and discipline. **Negative regression:** a 1-day-old bed is dry in all three.

### F3 — Medium [S] Cold uplift is unreachable outside the winter season
In `livestock-tick.ts:1005-1033`, the `tMinC < 0` uplift fallback is nested under `if (winterActive && headAfterFox > 0)` with `winterActive = !isPastureGrowingSeason(cropYearDay)` (`:1005`), so a freeze during the growing season gets no uplift. **Fix:** move the freezing-day uplift branch outside the `winterActive` guard. **Positive regression:** a growing-season night at −3 °C raises ration demand. **Negative regression:** a temperate growing-season day leaves demand at baseline.

### F4 — Low [S] Wind-chill shelter factors are duplicated literals
`livestock-tick.ts:203-216` hard-codes barn/shelter/windbreak cold-cut factors, duplicating `shelterThermalRelief(...).coldFactor` (`livestock-ration.ts:963-1004`). They agree today but are two authorities. **Fix:** call `shelterThermalRelief(herd.shelterKind).coldFactor` in `thermalReserveForHerd` instead of the inline switch. **Positive regression:** changing the shared table changes both the warning and the mortality math. **Negative regression:** an unsheltered herd uses the neutral factor in both.

### F5 — Low [S] Infinity cover-days sentinel lacks an unbounded flag
`reserveCoverageDays` maps `Infinity` to `UNBOUNDED_DAYS_SENTINEL = 999` (`livestock-reserves.ts:350`); `reserveQualityReport` (`:344-345`) rounds it without an `unbounded` flag, so 999 can be read as a literal 999-day reserve. **Fix:** emit `unbounded: true` alongside the sentinel. **Positive regression:** a herd with no feed draw reports `coverageDays: 999, unbounded: true`. **Negative regression:** a finite reserve reports `unbounded: false`.

## Resolved since the prior audit

- **Former H2 — `get_herd_status` regime-blind:** RESOLVED. `tools/registry/foundation.ts:84,219,245` uses `weatherForStateRead` with the run seed/climate, matching the tick (`livestock.ts:377-386`) and observation (`observe-views.ts:2144`). [S]
- **Former H1 (part) — heated-water input absent:** `grazing.ts:465-471` now has an optional `waterHeated` input; the tool-side default remains F1. [S]

## Verified working (not findings)

`RUMINANT_COLD_UPLIFT`/`MONOGASTRIC_COLD_UPLIFT`/`WINTER_BEDDING_MULTIPLIER` (`grazing.ts`), `winterRationForHousing`, `coldStressIndex`/`stressIsDangerous` (`livestock-depth.ts`), `reserveCoverageDays`/`dailyMortality` (`livestock-reserves.ts`) and `normalizeCalibratedSpeciesId` (`calibrated-livestock.ts`) are live; `get_winter_ration`/`move_herd`/`manage_water_ops` are registered. No runtime probe or artifact regeneration.
