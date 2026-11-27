# Stage 1 — Orientation

## Intended contract

`lat.md/engine-support.md#Rules and calibration:37-41` says the calibration registry records support claims for rules (`src/farmbench/engine/calibration-registry.ts#CalibrationBand`, `#CalibrationClaim`). `lat.md/validity.md#Calibration and performance:19-25` says per-domain bands plus `calibrationAcceptanceGate` turn band dispositions into a publish decision, and `lat.md/scripts-and-tooling.md#Calibration and release:25-29` names `scripts/calibration-report.ts#runCalibrationReport` as the calibration report builder. Read together, an agent should see **two release paths and their inputs**: a claim-based registry verdict and a band-based acceptance verdict, with their agreement deciding release.

## What works

- Both paths are implemented and independently callable: `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport:174` / `#calibrationReleaseGate:225` and `src/farmbench/validity/calibration.ts#evaluateCalibrationBands:1243` / `#calibrationAcceptanceGate:1295`.
- A single combined entry point exists: `scripts/calibration-report.ts#buildCalibrationRelease:1059` builds both and ANDs them at lines 1136-1144.
- Public schema plumbing is live: `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema:253` / `#fallbackArgKeysFor:240` are consumed by `src/farmbench/tools/registry.ts:238-243,297-298,338-342`, so tool arguments are discoverable.

## What is broken or missing for an AI agent

- **Neither release path is observable from the agent's tool surface.** `--seed 1` dispatcher probe (`createRun({seed:'1'})` → `createSession` → `invokeTool('get_observation')`): 403 registered tools, `get_observation` succeeded, but `calibRelatedTools` are only `get_corn_mrtn_n_rate_band`, `release_lien`, `release_beneficials`, `claim_*`, `calibrate_equipment`, `get_forecast_calibration` — none is a calibration registry/band release tool. `registryHasCalibrationReleaseTool: false`.
- `src/farmbench/engine/observe.ts#buildObservation:667` has **no** calibration/registry/release field (probe `phraseHitsInObservation`: calibration=false, registry=false, release=false; "band" only matches reputation/buyer standing). Live callers: `src/farmbench/tools/registry/observe.ts#get_observation:251,260`, `src/farmbench/runner/play.ts:67`, `src/farmbench/runner/delegation.ts:126`, `src/farmbench/validity/performance.ts:169` — so the omission reaches every agent view.
- `farmbench --help` (probed) has no `calibration` command; the only surface is `bun scripts/calibration-report.ts` / `bun run calibration:report`.
- `scripts/release.ts#RELEASE_COMMANDS:28-41` contains nine steps (release-metadata, security, types, lint, architecture, catalog, golden, cli-help, smoke) and **no calibration step**, so `runReleaseWorkflow:44` never sees either verdict.

## How to fix

1. Add a read-only tool `get_calibration_release` in a registry tool group that returns both verdicts plus an `agreement` field; because `input-schema-fallbacks.ts` is the schema source, add its argument keys to `TOOL_ARG_KEYS_BY_NAME`.
2. Extend `src/farmbench/engine/observe.ts#Observation` with a bounded `calibrationRelease` view (registry status, band status, agreement, blocker counts) so `get_observation` surfaces it without a hidden-state lookup.
3. Add `farmbench calibration report [--accept-provisional]` to `src/farmbench/cli.ts#runCli` delegating to `runCalibrationReport`, and insert a `calibration` step into `scripts/release.ts#RELEASE_COMMANDS`.
