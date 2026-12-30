# 01 — Orientation

**Loop stage:** read the engine-support and calibration docs; does the agent see both release paths and their inputs?

## What the docs promise

- `lat.md/engine-support.md#Rules and calibration` says `src/farmbench/engine/calibration-registry.ts#CalibrationBand` "registers calibration claims so a published band can be checked against a measurement rather than trusted as prose". It also separates the equipment-maintenance calibration from the validity calibration bands and states neither reads the other.
- `lat.md/validity.md#Calibration and performance` says `evaluateCalibrationBands` compares modeled values with `CALIBRATION_BANDS` tolerances and `calibrationAcceptanceGate` turns band dispositions into a publish decision; `CALIBRATION_DEVIATION_REVIEWS` scope and expire waivers; V8 consumes the metrics.

Both texts describe a **release-time** path, not a game-time path. There is nothing in either doc describing a farmer-facing input to either path.

## What an agent can actually see

- `listTools()` returns 526 tools. Filtering names for `calibrat` yields only `[recalibrate_sensor, calibrate_equipment, get_forecast_calibration]`; for `band` only `[get_corn_mrtn_n_rate_band, husbandry_task]`. None of these touch the validity registry or the acceptance bands. (Runtime probe `/tmp/list-tools.ts`.)
- `src/farmbench/engine/observe.ts#buildObservation` exposes no band, registry, claim, or release-status field. The only string matches for `calibration` in the file are the forecast-calibration enabling tool (line 936) and the livestock TMR `calibrationDebitPct` (4015, 5545).
- `src/farmbench/tools/input-schema-fallbacks.json` has keys for equipment calibration (`calibrationDaysAgo`, `calibration_days_ago`), not validity bands or registry claims.

## Orientation for the two release paths (author/operator view)

| Path | Entry point | Live caller |
|---|---|---|
| Registry report | `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport` (192) | `scripts/calibration-report.ts#buildCalibrationRelease` (1348) |
| Registry gate | `src/farmbench/engine/calibration-registry.ts#calibrationReleaseGate` (245) | `scripts/calibration-report.ts` (1349); tests |
| Band report | `src/farmbench/validity/calibration.ts#evaluateCalibrationBands` + `calibrationAcceptanceGate` (1421) | `scripts/calibration-report.ts` (1363, 1369) |
| Band gate (release) | `src/farmbench/validity/gates.ts#evaluateCalibration` (1172) | `evaluateValidityGates` (651) ← `scripts/validity-gates.ts` ← `scripts/release.ts` |

So an operator can see both paths; a **farmer agent cannot**. The prompt's stage 1 asks whether the agent sees both release paths and their inputs — the answer is no, and there is no documented agent gesture for them.

## Verdict

**Exposed to the operator CLI, not to the agent tool surface.** This is consistent with the sibling waiver-scope audit and is a documentation gap rather than a bug in the gates themselves.

## Evidence

- `doc-verified`: `lat.md/engine-support.md#Rules and calibration`, `lat.md/validity.md#Calibration and performance`.
- `source-verified`: `observe.ts#buildObservation`, `calibration-registry.ts#buildCalibrationReport` (192), `#calibrationReleaseGate` (245), `validity/calibration.ts#calibrationAcceptanceGate` (1421), `gates.ts#evaluateCalibration` (1172).
- `runtime-probed`: `/tmp/list-tools.ts` → 526 tools, 0 matching.
