# Stage 3 - Leaf wetness

## What works (source-verified)

- `src/farmbench/engine/pests.ts#leafWetnessHours({precipMm, tMinC, tMaxC, humidityPct})`
  takes the greater of rain hours (`min(24, precip * 2.5)`) and dew hours
  (`min(10, max(0, 12 - tMinC) * humidity * 1.5)`), capped at 24 and floored at
  zero (lines 878-903). It is continuous in rain, temperature and humidity -
  not a constant - and validates its inputs.
- It is consumed by `src/farmbench/engine/crop-zones.ts#cropWeatherStress`
  (`leafWetnessHoursValue`, lines 1903-1912) and feeds
  `diseaseInfectionPressure` in the live agronomy tick.
- Greenhouse humidity-driven disease is separate and mode-aware (stage 6);
  it does not route through this leaf-wetness helper.

## Gaps for an agent

- **Wetness is not reliably published.** The stand's `leafWetnessHours` is
  written only together with a positive `infectionPressure`
  (`agronomy.ts`, lines 1980-1982) and is never cleared (N5). Crops with no
  disease profile - canola, for example - therefore always read null wetness,
  and the canola wet-night shatter credit is always zero
  (`crop-completion-harvest.ts`, line 1258; `crop-zone-commit.ts`, line 460).
- **Zone stands get no wetness at all.** `advanceZoneTick` builds zone quality
  with `pestQuality: ... ?? 1` and never computes leaf wetness (N1), even
  though zoned harvest is the shipped settlement path.
- **Daily value, quarter-day consumers.** The same daily wetness is reused on
  all four agronomy ticks with no phase weighting (M2).
- **Dew ignores wind and cloud.** A windy, clear night dries the canopy but the
  helper still credits dew hours from `tMin` and humidity alone (L1).

## Verdict

**Exposed and functional as a helper**; not reliably published to the agent
and absent from zone stands.
