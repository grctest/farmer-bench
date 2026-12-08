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

## Enhancement pass

Re-verified every finding against current source (read/grep only; no runtime probe).

- Confirmed: TD-C (`infrastructure.ts:1004-1007`; `crop-interventions.ts:215-216`),
  TD-A (`field-work.ts:1397-1406`, keys echoed at `:1472`), TD-D
  (`tile-drainage.ts:724-788`; `automation.ts:305-328`).
- Corrected: TD-B - the finding is true but `manage_water` moved to
  `tools/livestock/livestock.ts:180` (cited `:142`); `get_drainage_status` still returns
  `enablingTool: 'manage_water'` on the healthy path (`infrastructure.ts:954-958`).
- Invalidated: none.
- New: NEW-01 (Low) - the `tileInstalled: false` row in `get_drainage_status` is
  unreachable because of the `drainage !== undefined` filter (`infrastructure.ts:910-916`).
- Fix review: TD-B, TD-C and TD-D fixes valid as written; TD-A's fix is valid but the
  claim "unknown args already fail schema validation" was not confirmed, and exposing a
  validated custom design is a cleaner alternative given `validateTileSystem`.
- Could not re-verify: yield recovered from drainage over a season, mm-level compounding
  and seeded blowout frequency (runtime quantities; no run).

Queries used: reads of `engine/tile-drainage.ts`, `engine/automation.ts`,
`engine/crop-interventions.ts`, `tools/registry/{field-work,infrastructure}.ts`;
grep for `lastTileInspectionDay`, `manage_water`, `install_tile`.

Evidence-class summary of the enhancement pass: all re-verified claims are **source-verified**.
