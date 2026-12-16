# Stage 1 - Orientation

What the agent needs at dawn: the active regime, the water baseline and the
field's soil-water state.

## What works (source-verified)

- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`)
  publishes the active climate regime, bounded history and catalog definition;
  `src/farmbench/engine/weather.ts#climateRegimeForYear` and
  `#advanceClimateState` are the authorities, and `#createClimateSystem` is the
  single catalog-aware resolver consumed by the agronomy system.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`)
  reads soil moisture, texture, field capacity and wilting point from persisted
  `SoilState` (`src/farmbench/engine/soil.ts#createSoil`), plus trafficability.
- The observation publishes the realized-vs-anchor precipitation gap:
  `src/farmbench/engine/observe-views.ts` lines 2291-2295 and 3622 fill
  `dailyAnchorGapMm` / `seasonAnchorGapMm` from
  `src/farmbench/engine/calibrated-weather.ts#amesPrecipitationAnchorGapForSeason`.
- The Ames anchor itself is a published committed constant
  (`calibrated-weather.ts#AMES_ANCHOR`: 959 mm/yr, 9.2 C, 101.8 wet days,
  15.3 MJ/m2/day, 3.2 mm/day et0, 0.25 mm wet-day threshold).

## Gaps for an agent

- There is no season-scale regime tool: `get_climate` describes the regime, but
  no tool publishes expected remaining-season precipitation or the normal
  monthly distribution (High, shared with stage 2).
- The anchor gap is pro-rated linearly (`959 * day / 365`), while rainfall is
  strongly seasonal, so the mid-season number mixes seasonality with regime
  (Medium).

## Verdict

**Exposed and functional** for regime and soil water; the seasonal water
baseline is only partially visible.
