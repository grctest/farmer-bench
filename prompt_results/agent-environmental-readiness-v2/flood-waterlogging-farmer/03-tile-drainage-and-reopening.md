# Stage 3 - Tile drainage relief and field reopening

Goal: drainage removes water and reopens fields for work.

Status: **works, with a rate error and an access-bypass edge.**

## What works

- `install_tile` is a public field-work tool (`src/farmbench/tools/registry/field-work.ts:1381`)
  and `repair_tile` is a work order (`src/farmbench/tools/registry/infrastructure.ts:1002`),
  with `get_drainage_risk` naming the enabling tool per state (`observability.ts:2514`).
- Tile drainage is the sole writer of drainage into soil water: `tileDrainageForSoilWater`
  (`src/farmbench/engine/tile-drainage.ts:229`) supplies depth to `updateSoilWithFlux`, which
  is the single path documented in `lat.md/weather.md#Per-field weather and soil settlement`.
- Effective capacity is condition-, outlet-, blowout- and asset-service-adjusted
  (`tile-drainage.ts:185`), so a degraded system drains less.
- `tileReopensField` (`tile-drainage.ts:387`) is consumed by agronomy
  (`src/farmbench/engine/agronomy.ts:1433`) to let drained land reopen earlier, and
  `drainedWaterloggingFactor` (`tile-drainage.ts:293`) relieves waterlogging stress in the
  same tick (`agronomy.ts:1774`).
- A blowout queues a paid repair order and emits one `TILE_BLOWOUT` notice
  (`agronomy-field-weather.ts:190`-`206`).

## What is broken

1. **Tile capacity is applied four times per day.** `tileDrainageForSoilWater` is called
   without `hours` (`agronomy-field-weather.ts:317`-`320`), so `dailyTileDrainageMm` uses its
   default 24 h and returns the full daily capacity. The surrounding `updateSoilWithFlux`
   runs on a quarter-day flux with `hours: 6` (`agronomy-field-weather.ts:325`), i.e. four
   times a day. A tile therefore removes up to 4x its design coefficient per day while excess
   water exists. See FLO-01.
2. **A blown-out tile can still reopen a field.** `tileReopensField` returns `true` as soon
   as the water is below the 0.95 trafficability threshold (`tile-drainage.ts:411`-`412`)
   before consulting blowout/outlet state; `effectiveDrainageCoefficientMmPerDay` is only used
   in the branch above the threshold (`:416`-`427`). A field between the 0.85 wet gate and
   0.95 is exactly the band where this matters, so broken drainage can bypass the traffic
   gate. See FLO-03.

## Fix

Pass the elapsed phase hours to the tile call - `hours: 6` matching the soil flux (or derive
from the phase) at `agronomy-field-weather.ts:317`. In `tileReopensField`, return `false` when
`field.tileBlowout === true` or the outlet is blocked before the fast path at
`tile-drainage.ts:411`.

Positive regression: a design tile drains at most one design day per simulated day, and a
blown-out tile cannot reopen wet ground.

Negative regression: a healthy tile's relief and the existing seeded draws are unchanged; only
the over-drain and the broken-tile bypass are removed.
