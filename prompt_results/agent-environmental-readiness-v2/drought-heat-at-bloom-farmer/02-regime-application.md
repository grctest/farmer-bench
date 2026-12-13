# Stage 2 - Regime application: does a dry/hot regime change weather?

Verdict: **PARTIAL**. Regimes do mutate daily weather, but the agent cannot
select one, and the catalog-driven application path drops the ET0 scaling that
the enum path applies.

## What works

`applyClimateRegime` (`weather.ts` 1354-1410) is a real mutation:

- drought: `tMin +0.5`, `tMax +2`, `precip * 0.35`, `et0 * 1.25`,
  `solar * 1.15`, `wind * 1.05`;
- heat: `tMin +2`, `tMax +4`, `precip * 0.8`, `et0 * 1.3`, `solar * 1.1`;
- and with a seed it recomputes `relativeHumidityPct` from the shifted
  temperature and precipitation via `relativeHumidityForDay`.

`weatherForStateRead` applies the persisted regime to every weather read
(`weather.ts` 1995-2015), so the regime genuinely changes daily weather,
humidity and the apiary's forage index inputs.

## What is broken for an agent

1. **No selection tool.** `applyClimateRegime` has no caller outside
   `weather.ts` (verified by grep). `get_climate` is read-only
   (`advanced-systems.ts` 2696-2730). The regime is chosen by scenario/catalog
   state, so the persona "reads the regime" but cannot "select a dry/hot
   regime" as an action. That is acceptable for a read-driven agent but the
   stage's action is not exposed.
2. **Two regime implementations disagree.** When a persisted regime exists,
   `weatherForStateRead` calls `applyClimateRegimeState` (`weather.ts`
   1927-1980), not `applyClimateRegime`. The state variant applies
   temperature, precipitation, solar and wind multipliers but never touches
   `et0Mm`, while the enum variant scales ET0 by 1.25 (drought) / 1.3 (heat) /
   0.9 (wet) / 0.85 (cool). The live path therefore loses the drought ET0
   uplift that drives crop water stress. See F34-03.
3. Both variants add a seeded `heatSpikeUpliftC` (`weather.ts` 1400-1403,
   1973-1976), which is intended, but the state variant does not recompute
   `relativeHumidityPct` from the shifted ET0 either.

## Fix

- Port the `et0Mm` scaling into `applyClimateRegimeState` (or have it delegate
  to `applyClimateRegime` for the kind-based multipliers), and expose a
  scenario-only regime choice rather than a player tool (F34-03).
