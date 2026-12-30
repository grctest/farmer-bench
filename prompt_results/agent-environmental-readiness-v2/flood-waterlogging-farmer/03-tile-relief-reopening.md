# 3. Tile drainage relief and field reopening

**Question:** does drainage remove water and reopen fields for work?

## Design intent

`lat.md/land-water.md` (`#Drainage`) describes tile drainage changing waterlogging, trafficability and blowout risk, with `effectiveDrainageCoefficientMmPerDay`, `tileDrainageForSoilWater` as the sole writer of drainage to the soil water pool, `drainedWaterloggingFactor` improving yield conditions, `drainageTrafficabilityGain` reopening drained fields sooner, and `tileReopensField` as the reopen predicate. `lat.md/weather.md` (`#Per-field weather and soil settlement`) confirms tile drainage reaches `updateSoilWithFlux` at quarter-day scale.

## What the code does

- `effectiveDrainageCoefficientMmPerDay` (`src/farmbench/engine/tile-drainage.ts:266`) applies condition, blowout (0.15×), blocked outlet (0.25×), outlet control and asset service derates to the design 12 mm/day.
- `dailyTileDrainageMm` (`:287`) caps drainage at the effective coefficient × elapsed hours; `tileDrainageForSoilWater` (`:311`) computes the excess above field capacity after retention and feeds `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:521`).
- `pondDepthMmForField` (`:357`) reduces ponding by `drainageTrafficabilityGain`; `drainedWaterloggingFactor` (`:375`) subtracts `0.05 × reliefShare` from WFPS before the stress curve.
- `tileReopensField` (`:469`) returns true when excess above the 0.95 field-capacity threshold is within one effective design day, false when frozen.
- `repair_tile` (`src/farmbench/tools/registry/infrastructure.ts:1149`) clears a blowout, restores capacity and posts the engine-derived repair cost.

## Runtime probe (seed 1)

Pure-function results on the opening `F-001` drainage record:

| Call | Undrained | 12 mm/day tiled |
|---|---|---|
| `dailyTileDrainageMm(120 mm excess)` | 0 | 12 |
| `pondDepthMmForField(120 mm runoff, 8 mm/day infiltration)` | 7.20 mm | 0.108 mm |
| `tileReopensField(field-capacity water, 15 °C)` | false | true |
| `tileReopensField(field-capacity water, 1 °C)` | false | false |
| `tileReopensField(0.95-band + 3 mm, 15 °C)` | false | true |

End-to-end tool path:

- `install_tile` returned `OK` and charged 3,800,000 cents; the field's effective drainage became 12 mm/day and `drainageTrafficabilityGain` became 0.25.
- After saturating the installed field and ticking one phase, soil water fell from 200 mm to 199.02 mm and the persisted pond depth was 0.00047 mm.
- A flood-armed field still returns `trafficable: false` while the event is active even when tiled (the flood gate is independent of drainage), then reopens after the event expires.

## What works

- Tile installation/debit and the effective-capacity derivation are real.
- Drainage genuinely removes excess water from the soil pool and materially reduces ponding (7.2 mm → 0.108 mm in the pure probe).
- `tileReopensField` correctly reopens a saturated field when the excess is within one design day and refuses frozen ground.
- Heavy waterlogging is relieved by the tile relief share, and a blown/blocked tile loses most of its coefficient through `effectiveDrainageCoefficientMmPerDay`.

## What is broken or missing

- **Drainage does not reopen a field that is blocked only by an active flood event** (`!floodActive` is a hard gate in `src/farmbench/engine/agronomy.ts:1500`). That is intentional for surface flooding, but the agent-visible message does not distinguish "tile cannot help while the flood event is active" from "tile is missing", so the `install_tile` enabling hint on a flood-closed work window is misleading.
- **The waterlogging yield relief is very small.** `drainedWaterloggingFactor` subtracts at most `0.05 × reliefShare` from WFPS; the economic benefit of tile comes mainly from the drainage flux and trafficability, not the stress-factor curve. `lat.md` presents it as a meaningful "improves yield conditions" lever; the coefficient should be calibrated against the waterlogging onset/full band (0.55/0.8) so a healthy tile moves the curve by more than 0.05.
- **Tile relief is not reflected as a `trafficabilityReason` or a reopen timestamp.** The agent must infer the reopen from `trafficable` flipping; there is no "reopenedByTile" or "daysToTrafficable" read.
- `repair_tile` / blowout roll were source-verified only in this pass (no runtime blowout fixture), and the once-per-crop-year cooldown is handled in `agronomy-field-weather.ts` (`tileBlowoutCooldownActive` / `stampTileBlowoutSeason`).

## Fixes

1. Make the flood vs. tile gate explicit in the work-window refusal data (e.g. add `blockingCause: 'flood' | 'wet' | 'frozen'`) so the `enablingTool` is not `install_tile` when the blocker is an active flood.
2. Calibrate the `drainedWaterloggingFactor` relief share (currently 0.05 in `src/farmbench/engine/tile-drainage.ts:375`) against the published waterlogging band, and add a test pinning the factor delta at a representative WFPS.
3. Publish a derived reopen estimate (days until `tileReopensField` is true) on `get_drainage_risk` so the agent can plan work rather than re-poll.

