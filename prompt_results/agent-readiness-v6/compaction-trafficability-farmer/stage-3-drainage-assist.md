# Stage 3 -- Drainage assist

`install_tile` (`*`), `manage_water_ops` (`M/A/E`) with `outlet`/`block`/`unblock`,
`repair_tile` (`M/A/E`).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `install_tile` `field-work.ts:1357`; water ops `waterOpsToolEntries`; `repair_tile` |
| Reachable | pass | phase-gated |
| Executed | pass | `installTile` (`tile-drainage.ts:161`), Night drainage tick |
| Effective | pass | `dailyTileDrainageMm` (`:206`), `drainedWaterloggingFactor` (`:293`) |
| Observable/recoverable | pass | `NOTICE-TILE-BLOWOUT`; `repairTileBlowout` (`:591`) |
| Settled/durable | pass | installation cost, coefficient, blowout state persisted |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `install_tile`, `manage_water_ops`, `repair_tile`.
- Engine: `installTile` (`src/farmbench/engine/tile-drainage.ts:161`),
  `dailyTileDrainageMm` (`:206`), `drainageTrafficabilityGain` (`:368`),
  `drainedWaterloggingFactor` (`:293`), `tileBlowoutProbability` (`:465`),
  `applyTileBlowout` (`:572`), `repairTileBlowout` (`:591`),
  `effectiveDrainageCoefficientMmPerDay` (`:185`).
- Night callers: `applyTileBlowout` from `agronomy-field-weather.ts:191`;
  `tileBlowoutProbability` at `:97`; `dailyTileDrainageMm` via `drainFieldWater`
  (`tile-drainage.ts:244`); `tileReopensField` in `agronomy.ts:1405`.
- Persisted state: `field.drainage` (tile coefficient, installed, outlet, blowout).
- Source symbol: `src/farmbench/engine/tile-drainage.ts#installTile`,
  `#dailyTileDrainageMm`, `#applyTileBlowout`.
- Evidence class: **source-verified**.

## Notes

CT-03 (prior) is verified resolved: `applyTileBlowout` is called from the Night weather pass
and `repairTileBlowout` lives in `tile-drainage.ts`.
