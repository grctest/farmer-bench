# Hail-swath farmer - environmental readiness audit

Lens: wind-driven hail swaths - swath geometry and per-field multipliers decide
which fields are struck and how hard, not a uniform regional storm. Fixed seed,
365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-swath-geometry.md](02-swath-geometry.md) |
| 3 | [03-per-field-intensity.md](03-per-field-intensity.md) |
| 4 | [04-damage.md](04-damage.md) |
| 5 | [05-response.md](05-response.md) |
| 6 | [06-settlement.md](06-settlement.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The swath is genuinely directional and per-field (`hailSwathForDay` from wind
and geometry, `hailDamageForField` multiplying regional x swath x risk), and the
resulting damage settles into stand quality and harvest. Weak points: the 30%
background intensity floor on off-swath fields, free microclimate
repositioning, and no agent-visible swath geometry. No High; three Medium, two
Low.

## Key sources

`src/farmbench/engine/weather.ts#hailSwathIntensity`, `#hailDamageForField`;
`src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`;
`src/farmbench/engine/yield.ts#hailDamageFactor`;
`src/farmbench/engine/crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE`,
`#HAIL_KILL_THRESHOLD`; `src/farmbench/engine/agronomy.ts` (lines 1770-1810);
`lat.md/weather.md#Field weather`.
