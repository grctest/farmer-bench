# Findings and fixes — livestock cold-winter ration

Severity: **H** = agent misled into fatal under-feeding, **M** = mechanics incomplete/inconsistent, **L** = polish. Labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. All six stale findings were re-checked; none reproduce differently.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| H1 | High | Confined housing silently assumes heated water | OPEN | 3,7 |
| H2 | High | `get_herd_status` regime-blind | OPEN | 1,7 |
| M3 | Medium | Bedding-dry window 2 days vs engine 7 | OPEN | 1,4,7 |
| M4 | Medium | Cold uplift unreachable outside winter season | OPEN | 2 |
| M5 | Medium | Wind-chill shelter factors duplicated | OPEN | 5 |
| L6 | Low | Infinity cover-days sentinel unflagged | OPEN | 6 |

## H1 — Confined housing assumes heated water (OPEN)

- **Evidence [source-verified]:** `grazing.ts:459-499` has no `waterHeated` input; `const heated = input.housing === 'confined'` makes frozen fraction/ice hours zero; tick uses `herd.waterQuality?.heated || heatedTroughs` (`livestock-tick.ts:886`).
- **Fix:** add `waterHeated` to `winterRationForHousing` and pass it from `get_winter_ration` (`tools/registry/field-work.ts:1387`).

## H2 — Regime-blind herd status (OPEN)

- **Evidence [source-verified]:** `foundation.ts:219-225` raw `dailyWeather`; tick `livestock.ts:377-386` and observation `observe-views.ts:2144` regime-aware.
- **Fix:** shared `herdWeatherFor(state, context)`.

## M3 — Bedding window mismatch (OPEN)

- **Evidence [source-verified]:** `foundation.ts:484,496` `<= 2`; `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`, `observe-views.ts:1933`).
- **Fix:** import the constant and add a three-surface test.

## M4 — Uplift season-gated (OPEN)

- **Evidence [source-verified]:** `livestock-tick.ts:988-1033` nests the `tMinC < 0` fallback under `winterActive = !isPastureGrowingSeason(cropYearDay)` (`:984-988`).
- **Fix:** move the fallback outside the guard.

## M5 — Duplicated wind-cut factors (OPEN)

- **Evidence [source-verified]:** `livestock-tick.ts:205-216` literals vs `shelterThermalRelief` cold factors (`livestock-ration.ts:963-1004`).
- **Fix:** call the helper.

## L6 — Sentinel unflagged (OPEN)

- **Evidence [source-verified]:** `reserveCoverageDays` Infinity -> `UNBOUNDED_DAYS_SENTINEL = 999` (`livestock-reserves.ts:350`); `reserveQualityReport:344-345` omits an unbounded flag.
- **Fix:** emit `unbounded: true`.

## Now resolved

**None.** The verified-correct set holds: `RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT`, `winterRationForHousing`, `WINTER_BEDDING_MULTIPLIER` in `grazing.ts`; `coldStressIndex`/`stressIsDangerous` in `livestock-depth.ts`; `reserveCoverageDays`/`dailyMortality` in `livestock-reserves.ts`; `thermalReserveForHerd` is private at `livestock-tick.ts:182` (public-citation caveat). `get_winter_ration`, `move_herd`, `manage_water_ops` are registered tools.

## Fix order

1. H1 + H2, 2. M3 + M4, 3. M5 + L6.
