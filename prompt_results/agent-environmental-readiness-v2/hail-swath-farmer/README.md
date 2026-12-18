# Hail-swath farmer - environmental readiness audit (re-audit)

Prompt: `prompts/environmental-prompts/14-hail-swath-farmer.md`.

Lens: wind-driven hail swaths - swath geometry and per-field multipliers decide
which fields are struck and how hard, rather than a uniform regional storm.
Fixed seed, 365 days, public tools (the audit is static: no season run, no test
suite and no provider was executed).

Evidence labels: **source-verified** (read from current `src/`),
**committed-artifact** (checked-in data/docs), **runtime-probed** (not used in
this re-audit), **historical** (previous report).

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

The swath is genuinely directional and per-field in the **stand** path
(`hailSwathIntensity` from wind and field location, `hailDamageForField`
multiplying regional x swath x risk), and that damage settles into stand
quality and harvest. The re-audit finds **4 High, 6 Medium, 5 Low** open
findings:

- **High:** grid quality is a one-day snapshot used as a season settlement
  factor; `hailDamagePct` is percent-written but fraction-read (making the hail
  alert and replant flags always fire); the 30% background intensity floor
  flattens the swath signal; zone stands take no hail quality loss and zoned
  harvest skips the grid factor.
- **Medium:** two divergent swath authorities (farm-plane vs per-field);
  unpriced caller-controlled microclimate geometry/risk; no swath geometry
  readout; the decisive hail constants are uncalibrated/unregistered; duplicate
  hail severity scales; the benchmark's hail-swath lens is a generic yield
  proxy.
- **Low:** unpublished stage weights; no hail limiter in the harvest explain;
  a dead `hailReplantRecommended` seam; stale damage telemetry; an
  advisory-only duplicate cell-weather helper.

Previous-report disposition: **5 findings - 0 fully resolved, 1 partially
resolved (M1), 4 still present (M2, M3, L1, L2)**. The prompt-claimed fixes
**H-01 (public arming)** and **H-04 (hail damage alert)** are verified resolved
in current code; the alert introduced a new unit bug (H2).

No runtime probe was run, so none of the above is a measured season outcome.

## Key sources

`src/farmbench/engine/weather.ts#hailSwathIntensity`, `#hailDamageForField`,
`#fieldLocationFromId`; `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`;
`src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor`;
`src/farmbench/engine/agronomy.ts` (~1769-1813, ~1974-1976, ~2123-2170);
`src/farmbench/engine/yield.ts#hailDamageFactor`;
`src/farmbench/engine/crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE`,
`#HAIL_KILL_THRESHOLD`; `src/farmbench/engine/crop-zones.ts#HAIL_EVENT_INTENSITY`;
`src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`;
`src/farmbench/engine/observe-alerts.ts` (~1328-1336);
`src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate`;
`lat.md/weather.md#Field weather`, `lat.md/spatial-realism.md#Grid truth`.
