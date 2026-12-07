# Stage 3 - Tile drainage relief and field reopening

Question: does drainage remove water and reopen fields for work?

## Design intent

`lat.md/land-water.md` "Drainage": `dailyTileDrainageMm` drains fields, `drainedWaterloggingFactor` improves yield conditions, and `drainageTrafficabilityGain` reopens drained fields sooner.

## What works

- `dailyTileDrainageMm` (`src/farmbench/engine/tile-drainage.ts:206`) caps removal at the effective design coefficient over the requested hours and never removes more than the excess.
- `tileDrainageForSoilWater` (`tile-drainage.ts:229`) computes excess above field capacity (with retention) and is consumed by `updateSoilWithFlux` as the tile-drainage term, so tile really lowers soil water.
- `drainedWaterloggingFactor` (`tile-drainage.ts:293`) sheds a share of ponded WFPS proportional to the effective coefficient, so a drained field scores at least as well as the same undrained field.
- `tileReopensField` (`tile-drainage.ts:387`) returns true when the tile clears saturation excess within a design day; it refuses frozen soil and undrained fields.
- `drainageTrafficabilityGain` (`tile-drainage.ts:368`) yields up to 0.25 gain, reduced by blowout or a blocked outlet.

## What is broken or missing for an AI agent

- `tileReopensField` is a read used to decide reopen; it is not in the default observation, so an agent cannot see "will this field reopen today".
- Reopening is only possible with a tile. An undrained field relies on gravity drainage and evaporation through `updateSoilWithFlux`; the agent is not told the expected timeline.
- A blowout or blocked outlet silently cuts the gain; the agent sees the notice only if it reads notices.

## How to fix

- Publish `tileReopensField` and `drainageTrafficabilityGain` per field in `get_field_status`.
- Surface blowout/blocked-outlet state in the compact observation with the repair enabling tool.
- Expose expected reopen days for undrained fields from the gravity-drainage path.
