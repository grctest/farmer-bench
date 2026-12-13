# Verification - tile-drainage farmer

## Fixed setup

No runtime was executed. Every claim is **source-verified**; none is **runtime-probed**. Any future run must record seed (e.g. 1), ruleset, opening scenario ("standard diversified farm") and horizon (365 days); no profitability claim is made here.

## What was verified (source-verified)

- Registry parity: `install_tile` (`src/farmbench/tools/registry/field-work.ts:1366-1500`), `repair_tile`/`get_drainage_status` (`src/farmbench/tools/registry/infrastructure.ts:914-1098`), `manage_water_ops` (`src/farmbench/tools/registry/water-operations.ts:89-...`).
- `installTile`, `effectiveDrainageCoefficientMmPerDay`, `tileDrainageForSoilWater`, `tileReopensField`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain` in `src/farmbench/engine/tile-drainage.ts`.
- Live agronomy path: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` -> `src/farmbench/engine/soil.ts#updateSoilWithFlux`; trafficability at `agronomy.ts:1430-1444`.
- Controlled outlet retention (`water-operations.ts:698-777`) and the Night drainage seam (`automation.ts:300-370`).
- Storm blowout, auto repair order, direct repair and one-time cost (`agronomy-field-weather.ts:85-262`; `infrastructure.ts:1002-1098`; `crop-interventions.ts:178-232`).
- Infrastructure assets, Night failures and drainage derates (`infrastructure-assets.ts:161-175`, `:3217-...`, `:1249-...`; `invariants-extra.ts:2101-2125`).

## What was not verified

- Any runtime behaviour, blowout frequency on a real seed, or profitability.
- Whether the caller-design discard in `install_tile` is a deliberate scope reduction or a regression (the prompt claims validation exists; source shows it does not).

## Queries used

- grep `tileReopensField|trafficabilityGain|drainageNightEffects|drainageTrafficabilityGain|validateTileSystem|repair_tile` in `src/`.
- grep `applyInfrastructureServiceDerates|infrastructureBlocksField` in `src/farmbench/engine`.
- Reads of `engine/tile-drainage.ts`, `engine/agronomy-field-weather.ts`, `engine/water-operations.ts`, `engine/soil.ts` (flux), `engine/infrastructure-assets.ts` (kinds, Night), `tools/registry/field-work.ts` (install), `tools/registry/infrastructure.ts` (repair/status), `tools/registry/water-operations.ts`.
- JSON surface: `src/farmbench/tools/input-schema-fallbacks.json` for `install_tile`/`repair_tile`.

## Evidence summary

- Source-verified: all stage mechanics and all nine findings.
- Committed-artifact: `lat.md/land-water.md#Drainage`, `lat.md/crops.md#Soil`.
- Runtime-probed: none.
- Historical: prior TD/M/L ids; only the current source state is reported.
