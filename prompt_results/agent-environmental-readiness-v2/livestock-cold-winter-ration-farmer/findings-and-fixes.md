# Findings and fixes — livestock cold winter ration

Severity: **H** = agent can be misled into fatal under-feeding, **M** = mechanics incomplete/inconsistent, **L** = polish. All 6 findings are `[source-verified]`; no runtime probe was performed. **No previously reported finding was resolved** — all six still reproduce.

## H1 — Confined housing silently assumes heated water

**Evidence** `[source-verified]`: `grazing.ts:459-470` `winterRationForHousing` has no `waterHeated` input and sets `const heated = input.housing === 'confined'`, so it reports `frozenWaterFraction = 0` and `iceBreakingHoursPerDay = 0` for every confined herd (`:471,498-499`). `waterFreezeFraction` returns 0 for heated (`livestock-reserves.ts:100-105`), but the tick's own freeze check uses the separately purchased `herd.waterQuality?.heated || heatedTroughs.includes(id)` (`livestock-tick.ts:886`). The ration read and settlement disagree.

**Fix:** add `waterHeated: boolean` (default false) to `winterRationForHousing`, sourced from `herd.waterQuality?.heated`/`extendedSystems.waterOps.heatedTroughs`; update `get_winter_ration` (`tools/registry/field-work.ts:1387`) to pass it.

## H2 — `get_herd_status` is regime-blind

**Evidence** `[source-verified]`: `tools/registry/foundation.ts:219-225` uses `dailyWeather(context?.seed ?? state.configId, state.clock.day)`; the tick uses `weatherForRunDay({ climate, ... })` (`livestock.ts:377-386`) and `buildObservation` likewise (`observe-views.ts:2413-2421`). A cool regime shifts tMin by −2 °C, so the tool's cold warning diverges from the live cold band. No `herdWeatherFor` helper exists.

**Fix:** share one `herdWeatherFor(state, context)` returning regime-aware `weatherForRunDay`; call it from `foundation.ts:221,246` and `observe-views.ts`.

## M3 — Bedding-dry window mismatch (2 days vs 7)

**Evidence** `[source-verified]`: `foundation.ts:484,496` treats bedding dry when `state.clock.day - lastBeddingDay <= 2`; the engine uses `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`) and observation uses the same 7 (`observe-views.ts:2154-2157`). The agent can be told bedding is dry while `herdDiscipline` already applies cold-wet losses.

**Fix:** import `BEDDING_DRY_DAYS` in `foundation.ts` and replace both literals; add a test agreeing across all three surfaces for a 5-day-old bed.

## M4 — Cold uplift unreachable outside the winter season

**Evidence** `[source-verified]`: `livestock-tick.ts:983-1046` nests both the stored winter-ration path and the `tMinC < 0` uplift fallback (`else if` at `:1033`) under `if (winterActive && headAfterFox > 0)`, where `winterActive = !isPastureGrowingSeason(cropYearDay)` (`:984-988`). A freeze during the growing season gets no uplift, contradicting the inline comment at `:978-982`.

**Fix:** move the `else if (tMinC < 0)` uplift branch outside the `winterActive` guard so any freezing day applies it.

## M5 — Wind-chill shelter relief uses duplicated literals

**Evidence** `[source-verified]`: wind-cut factors barn 0.1 / shelter 0.35 / windbreak 0.6 are hard-coded in `livestock-tick.ts:205-216`, while `shelterThermalRelief` publishes the same cold factors (`livestock-ration.ts:963-1004`). They agree today but are two authorities.

**Fix:** call `shelterThermalRelief(herd.shelterKind).coldFactor` in `thermalReserveForHerd` instead of the inline switch.

## L6 — Cover-days infinity sentinel not surfaced by all reads

**Evidence** `[source-verified]`: `reserveCoverageDays` returns `Infinity` (`livestock-reserves.ts:282`), mapped to `UNBOUNDED_DAYS_SENTINEL = 999` (`:350`), but `reserveQualityReport` applies `roundDays` at `:344-345` without an unbounded flag. An agent may read 999 as literal days.

**Fix:** emit the documented sentinel plus `unbounded: true` from `reserveQualityReport`.

## Previously reported, now resolved

**None.** All six prior findings still reproduce. The prior "verified correct" set holds: `RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT`, `winterRationForHousing`, `WINTER_BEDDING_MULTIPLIER` exist in `grazing.ts`; `coldStressIndex`/`stressIsDangerous` in `livestock-depth.ts`; `reserveCoverageDays`/`dailyMortality` in `livestock-reserves.ts`; `thermalReserveForHerd` is private at `livestock-tick.ts:182` (public-citation caveat). `get_winter_ration`, `move_herd` and `manage_water_ops` are registered tools.

## Verified correct (not findings)

- `grazing.ts:459-499` applies per-species cold uplifts and computes bedding/water demand from tMin; `livestock-reserves.ts` consumes reserves and settles cold-driven mortality.
- No live model provider was invoked; no runtime probe was claimed.
