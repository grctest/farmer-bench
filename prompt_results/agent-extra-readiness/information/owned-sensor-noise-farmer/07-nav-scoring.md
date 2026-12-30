# 07 — NAV scoring

Question: does `sensorCapitalCents` bucket the capital at settlement rather than losing it?

## Contract

`lat.md/scoring.md#NAV and outcomes` (`lat.md/scoring.md:9-30`) defines NAV as the single source of truth with a holding mark and a forced-liquidation mark; `lat.md/scoring.md:28` lists `sensors` among the optional buckets produced by live seams; `lat.md/information-programs.md:27` says `sensorResidualCents` values an installed sensor at or below its catalog purchase cost, preventing a purchase from minting NAV.

## Code path (`source-verified`)

- `sensorCapitalCents` (`src/farmbench/engine/scoring.ts:389`) is a module-private helper; live caller `reconcileNavBreakdown`/`navCore` at `src/farmbench/engine/scoring.ts:916`. It sums the active, non-expired sensors at the catalog `costCents` (fallback `sensorResidualCents(sensor.kind)` at `src/farmbench/engine/info-sensors.ts:272` when the catalog id is unknown).
- The bucket is summed into NAV (`src/farmbench/engine/scoring.ts:958`, `navAssetTotalCents` `:1511`), labelled `sensors: 'basis'` in `NAV_BUCKET_BASES` (`:151`) and registered in `NAV_BUCKET_PRODUCERS` (`:214`, `optIn: false`).
- Forced-liquidation basis applies the `sensors: 0.5` haircut (`FORCED_LIQUIDATION_HAIRCUTS`, `src/farmbench/engine/scoring.ts:1178`) versus `1` on the holding basis (`RAW_HAIRCUTS`, `:1210`). Terminal settlement recovers `liquidation.sensors` into the equipment tranche (`src/farmbench/engine/scoring.ts:1850`).
- Serialization: `sensors` is a declared optional money field in `NavBreakdownSchema` (`src/farmbench/runner/results.ts:109`).
- Read tool: `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts:1591`) calls `computeDetailedNav` and returns `components.sensors` plus the reconciliation.

## Fixed-seed runtime evidence (`--seed 1`)

`probes/probe-sensor-ab.seed1.out` → `nav` (one `soil_moisture_probe`, `24000c`):

| Field | Value |
|---|---|
| `navBefore.navCents` / `navAfter.navCents` | `22137700` / `22137700` |
| `navDeltaCents` | `0` |
| `breakdownSensors` | `24000` |
| `breakdownCash` | `9976000` |
| `breakdownBalanced` | `true` |

`probes/probe-sensor-settlement.seed1.ts` buys `soil_moisture_probe` + `farm_weather_station` (`89000c`) and compares the two bases:

| Basis | Before | After | Delta |
|---|---|---|---|
| Holding `components.sensors` | `0` | `89000` | `+89000` (cash `-89000`) |
| Holding total | `22102280` | `22102280` | `0` |
| Forced `sensors` | `0` | `44500` | `+44500` (50% haircut) |
| Forced total / terminal payout | `17385550` | `17341050` | `-44500` |
| `reconciliation.balanced` | — | `true` | — |

So the purchase does not mint NAV (holding is flat), the capital is carried in the `sensors` bucket at cost while in service, and forced liquidation / terminal settlement applies only the published 50% sensor haircut rather than losing the asset entirely.

## Note on the prior "unexported" finding

The earlier placeholder report flagged `sensorCapitalCents` as "symbol present but not exported". That is not a defect: it is an internal scoring helper with a live caller at `src/farmbench/engine/scoring.ts:916`; it is not named as a public API in `lat.md`, and the exported surfaces are `get_nav_breakdown` and the score breakdown. Re-verified: no dead published helper.

## Verdict

**Works.** Sensor capital is bucketed in NAV at cost under holding, 50%-haircut under forced liquidation, included in terminal settlement, and reconciles balanced.
