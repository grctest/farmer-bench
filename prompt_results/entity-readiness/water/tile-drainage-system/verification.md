# Verification - tile drainage system

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, no full
  check chain, no live model provider, no lat CLI).

## What I verified (source-verified)
- `DEFAULT_TILE_SYSTEM` = 15 m / 1.1 m / 12 mm/day / 95,000 c/acre; `TILE_DESIGN_BOUNDS`;
  `validateTileSystem` bounds and state-boundary enforcement (invariants-extra.ts:1919).
- `installTile`, `tileInstallationCostCents`, `effectiveDrainageCoefficientMmPerDay`
  (blowout 0.15, outlet 0.25), `dailyTileDrainageMm`, `tileDrainageForSoilWater`.
- `drainedWaterloggingFactor` (0.55/0.8), `drainageTrafficabilityGain` (cap 0.25),
  `tileReopensField` (soil temp >= 2 C).
- `tileBlowoutProbability`/`stormTileBlowoutProbability`, `applyTileBlowout`,
  `tileBlowoutRepairCostCents` (8%), `repairTileBlowout`, `decayTileCondition` (0.015,
  floor 0.35), `tileAnnualMaintenanceCents` (250), `waterwayAnnualMaintenanceCents`
  (1,200), `waterwaySedimentLossKgHa` (cap 5,000).
- Night wiring: `drainageNightEffects` called at automation.ts:305; annual maintenance
  posted day 1 (automation.ts:332).
- Tools: `install_tile` (field-work.ts:1360), `get_drainage_status`
  (infrastructure.ts:881), `repair_tile` (infrastructure.ts:969),
  `manage_water_ops` (water-operations.ts:87).

## What I could not verify
- Yield recovered from drainage over a season (runtime quantity, not measured).
- mm-level compounding of over-irrigation + blocked outlet (not re-probed).
- Actual seeded blowout frequency over 365 days.

## Commands / queries used
- `grep -rn "<symbol>" src/farmbench --include=*.ts` for each helper and tool name.
- `grep -n "export function|export const|..."` on `tile-drainage.ts` to enumerate surface.
- Direct reads of `engine/tile-drainage.ts`, `engine/automation.ts`,
  `engine/agronomy-field-weather.ts`, `engine/crop-interventions.ts`,
  `tools/registry/{field-work,infrastructure}.ts`, `lat.md/land-water.md`.
- `rg` unavailable; used the grep tool.

## Evidence-class summary
- source-verified: all material claims.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: prior ids (TD-01/02/04) re-derived from source before accepting as resolved.
