# Stage 1 - Soil N pool orientation

Does the agent see mineral N and saturation state before nitrogen is lost?

## What works

- `get_nutrient_status` returns soil N/P/K pools, pH, lime status, stone and
  compaction, a sufficiency row per nutrient with the limiting nutrient, and
  the fertilise enabling tool
  (`src/farmbench/tools/registry/observability.ts:2575-2661`).
  `source-verified`.
- `get_nitrogen_balance` returns the nitrate pool, live WFPS, today's
  denitrification and mineralization estimates, a leaching estimate, the
  anaerobic gate flag, season precipitation and, when the persisted ledger
  exists, season mineralized/denitrified/leached totals with the event count
  (`observability.ts:2665-2736`). `source-verified`.
- The soil N profile is seeded from `SOIL_NITROGEN_BASELINES` by texture with
  explicit nitrate, ammonium and active organic ranges, and
  `createSoil` keeps `nitrogenKgHa = nitrate + ammonium`
  (`src/farmbench/engine/soil.ts:102-146`, `189-217`). `source-verified`.
- The field observation exposes WFPS, pond depth and drainage condition, and
  the drainage-risk tool publishes WFPS, ponding, tile condition and
  trafficability (`observability.ts:2451-2517`). `source-verified`.

## Gaps

- `SOIL_NITROGEN_BASELINES` carries no source basis or tolerance, unlike the
  calibrated weather tables; its ranges are unexplained user-supplied values
  (`soil.ts:102` comment says so explicitly). `source-verified`.
- The orientation reads are daily-rate estimates, while the tick applies those
  rates four times per day (stage 2). The agent is shown one quarter of the
  actual loss. `source-verified`.

## Agent consequence

Orientation is complete in coverage - pools, WFPS, fluxes, ledger - but the
flux numbers it shows are not the flux numbers that settle.
