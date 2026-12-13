# Stage 2 - Cold uplift

Goal: `RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT` and the per-species demand raise
take effect under freezing weather.

## What works

- `grazing.ts#RUMINANT_COLD_UPLIFT` = 0.12 and `#MONOGASTRIC_COLD_UPLIFT` = 0.2 are
  applied in two places:
  - `winterRationForHousing` multiplies hay and silage kg/head/day by `1 + uplift` when
    `tMinC < 0` (ruminants are beef cow-calf, dairy, sheep and feedlot; everything else is
    monogastric);
  - the tick's fallback branch (`livestock-tick.ts` 1333-1398) raises `baselineNeedPerHead`
    by the same share when a species has no stored winter ration.
- The winter ration also raises bedding to `dailyBeddingKg(1) * 1.5`
  (`WINTER_BEDDING_MULTIPLIER`).
- The raised `feedNeedPerHead` flows into `herdSufficiency`, so it lowers feed sufficiency,
  draws reserves and raises mortality through `dailyMortality`. Cold therefore has a real
  economic bite when feed is short.

## What is broken or missing

- **The uplift only applies inside the calendar winter.** Both call sites are nested under
  `winterActive` (`!isPastureGrowingSeason(day)`, outside days 1-245). A frost on day 100
  or day 230 raises the thermal health penalty (bands are temperature-based) but does not
  raise feed demand, so the herd pays the cold cost without the ration response. See
  CW-02.
- **The uplift is flat and binary.** It keys on `tMinC < 0` only: a calm -2 C night and a
  -15 C wind-chilled night get the same 12%/20%. See CW-03.
- The uplift uses the raw `tMinC` from the regional weather path, not the field
  microclimate for grazing herds, so a frost pocket does not raise pasture-herd demand.

## Evidence

`src/farmbench/engine/grazing.ts#RUMINANT_COLD_UPLIFT` (116),
`#MONOGASTRIC_COLD_UPLIFT` (118), `#WINTER_BEDDING_MULTIPLIER` (128),
`#winterRationForHousing` (547-590),
`src/farmbench/engine/livestock-tick.ts` (1320-1400).
