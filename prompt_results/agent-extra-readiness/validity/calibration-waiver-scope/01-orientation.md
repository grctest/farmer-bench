# 01 — Orientation

**Loop stage:** does the agent see the calibration bands, their ranges and the deviation-review rules?

## What the docs promise

- `lat.md/validity.md#Calibration and performance` says per-domain calibration bands are the finer gate: `evaluateCalibrationBands` compares modeled values with `CALIBRATION_BANDS` tolerances, `calibrationAcceptanceGate` turns dispositions into a publish decision, and "Fail-closed deviation waivers are scoped and expire through `CALIBRATION_DEVIATION_REVIEWS` and `deviationReviewFor`".
- `lat.md/validity-evidence.md#Coverage registers and calibration bands` describes the coverage cross-check between required source constants and bands.
- Neither document promises a tool surface. Both describe a release/validity pipeline.

## What the code actually exposes

- **No agent-facing surface.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` builds the public tool list (882). A runtime enumeration of `listTools()` returned **526 tools; zero** match `calibration band`, `deviation review` or `waiver`.
  - `calibrate_equipment` is the equipment-maintenance sense explicitly excluded by `lat.md/validity.md` ("not the equipment-maintenance `calibrate_equipment` routine").
  - `get_forecast_calibration` scores forecast submissions, not calibration bands.
- **No observation field.** `src/farmbench/engine/observe.ts#buildObservation` (5509) carries farm state only; no validity/calibration/waiver state is published to the agent.
- **No state mutation path.** `src/farmbench/validity/calibration.ts#CALIBRATION_DEVIATION_REVIEWS` (1520) is a compile-time `readonly` array. There is no tool, action, dispatcher route or artifact input that accepts a review.
- **Docs accuracy.** `lat.md/validity.md` does not claim agent visibility, so the docs are not lying — but the prompt's framing ("does the agent see the bands…") assumes an orientation surface that does not exist.

## Verdict for this stage

**Not agent-reachable (by design for the current benchmark).** Documented guarantee is a release gate; an agent playing the farm never sees bands, ranges or review rules and cannot attach a review.

## Evidence

- `source-verified`: `src/farmbench/tools/registry.ts#listTools`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/validity/calibration.ts#CALIBRATION_DEVIATION_REVIEWS`.
- `runtime-probed`: `/tmp/list-calib-tools.ts` enumerated 526 tools with 0 calibration-band/review hits.
- `doc-verified`: `lat.md/validity.md#Calibration and performance`, `lat.md/validity-evidence.md#Coverage registers and calibration bands`.

## Fix

Either state explicitly in `lat.md/validity.md` that calibration bands are exclusively a pre-release gate with no agent surface (so audits do not expect an agent path), or add a read-only `get_calibration_bands` observation/tool if the benchmark wants the agent able to reason about them. See `findings-and-fixes.md#F-01`.
