# Stage 6 — Skip probe

Omitting the artifact one path consumes must not let the other path publish.

## What works

`catalogGate` consumes collected claims (`calibration-report.ts:1076-1083`); `acceptanceGate` consumes `buildDefaultCalibrationObservations(root)` (`:1099`). Because `ok` ANDs both (`:1142-1150`) and adds source-coverage/provisional checks, omitting either input leaves the other unable to publish.

## What is broken or missing for an AI agent

The probe cannot be completed without modifying catalog/observation inputs, which this audit must not do. `[source-verified]` the AND condition is the structural guarantee; no bypass branch exists.

## How to fix it

Add a unit test that calls `buildCalibrationRelease` with a root lacking one input and asserts `ok:false` and the matching blocker id.

## Evidence

[source-verified] `calibration-report.ts:1065-1168`. [runtime-probed] current blocked state is consistent with the guard.
