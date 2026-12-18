# Field-microclimate farmer - environmental readiness re-audit

Lens: per-field frost pockets, elevation, hail exposure and drydown rate making
identical regional weather produce different field outcomes. Fixed seed, 365
days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This re-audit is static: no `bun test`, no
check chain and no 365-day season run was executed, so no **runtime-probed**
claim appears below.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-field-resolution.md](02-field-resolution.md) |
| 3 | [03-frost-elevation.md](03-frost-elevation.md) |
| 4 | [04-hail-exposure.md](04-hail-exposure.md) |
| 5 | [05-drydown.md](05-drydown.md) |
| 6 | [06-differential-harvest.md](06-differential-harvest.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The four profile dimensions are read and applied somewhere real - frost and
elevation in field weather and the frost-kill floor, hail in
`hailDamageForField`, drydown in grain harvest moisture - and the profile is
published in the field observation. But the lens is not yet trustworthy
end-to-end:

- the profile is agent-writable for free (`set_field_microclimate`), so the
  supposed exogenous differentiation can be maxed on every field;
- the opening field's catalog profile is the neutral entry and newly acquired
  fields never get a profile, so a normal run starts with no heterogeneity;
- the published frost-escape projection inverts the frost-pocket sign (a colder
  pocket reports a longer margin), and the harvest booking frost gate reads
  regional weather only;
- many live reads still resolve regional weather without the profile, and the
  opt-in grid coupling double-applies the profile while the profile-aware cell
  helper remains uncalled.

Severity counts in this re-audit: 4 High, 8 Medium, 4 Low. No Critical.
Previous report: 1 finding resolved (M3), 3 partially resolved (M2, L1, L2),
1 still present (M1).

## Key sources

`src/farmbench/engine/weather.ts#fieldWeather`, `#fieldLocationFromId`,
`#hailDamageForField`, `#hailSwathIntensity`, `#fieldWeatherProfileForField`,
`#frostPocketOffsetForProfile`, `#MICROCLIMATE_CATALOG`;
`src/farmbench/engine/spatial/weather-field.ts#cellDelta`, `#cellWeatherInputs`,
`#standardCellWeatherFor`, `#hailSwathForDay`;
`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`;
`src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`;
`src/farmbench/engine/phenology.ts#frostEscapeProjectionFor`;
`src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate`,
`#getFieldHarvestOutlook`;
`src/farmbench/tools/registry/observability.ts#getFieldMicroclimate`;
`lat.md/weather.md#Field weather`,
`lat.md/environmental-systems.md#Weather, physics and reachability`.
