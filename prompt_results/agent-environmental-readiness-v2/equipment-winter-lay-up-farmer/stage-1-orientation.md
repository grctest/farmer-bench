# Stage 1 — Orientation (winter-lay-up farmer)

Verdict: **Works.**

## What works

- **[S]** `get_machinery_status` publishes `laidUp`, `layUpYearIndex`, `layUpCoverActive` and cold-exposure state; `lat.md/machinery-labor.md#Acquisition and auctions` documents that `lay_up_machine` sets `layUpRequested` and lays machines up in `standard` runs through the shared night pass.
- **[S]** `machinery-system.ts#layUpProtectionActive:1529` and `#layUpCoverActive:1548` are the read-side predicates, so status and enforcement share one definition.

## What is broken / missing for an AI agent

- **[S]** No `remainingExposureNights` readout (`F-04`), so an agent cannot tell how close an unprotected machine is to the exposure-loss cap.
- **[S]** The `fuelLitres` argument is visible in schemas but ignored (`F-03`), so the status cannot reflect a requested fuel treatment.

## Fix

Publish `coldExposureCount`/`remainingExposureNights` and either implement or remove `fuelLitres`.

## Evidence

[S] `src/farmbench/engine/machinery-system.ts:1529-1553,1733`, `src/farmbench/tools/registry/machinery-logistics.ts:1131-1132`, `lat.md/machinery-labor.md#Acquisition and auctions`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Orientation'. Governing symbols re-verified in `src/`: `COLD_WEAR_MULTIPLIER`, `sellAutomationAsset`, `workWindowGateForOrder`. Leading caveat: [High] `applyMachineLayUp` is still private and the six-night cold-loss cap remains.
