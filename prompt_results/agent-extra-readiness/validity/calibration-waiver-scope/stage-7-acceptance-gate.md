# Stage 7 — Acceptance gate

The aggregate acceptance decision must reject an improperly waived band.

## What works

`calibrationAcceptanceGate` blocks on missing observations, incompatible units, and any documented deviation without an in-scope `accept` review (`calibration.ts:1338-1379`). `buildCalibrationRelease.ok` ANDs `acceptanceGate.ok` with catalog/coverage gates (`:1142-1150`).

## What is broken or missing for an AI agent

[runtime-probed] `bun run calibration:report -- --report-only` → `status: blocked`, band gate blocked (2 missing observations), 2 rejected deviations (`waterlogging-onset`, `revenue-guardrail-maximum`), 5 accepted. Both release paths agree on blocked. The verdict is CLI-only and the report is currently blocked; an agent cannot see it mid-season, and `bun run check`/`RELEASE_COMMANDS` do not run `calibration:report`.

## How to fix it

Add the calibration release verdict to V8 evidence and to the operator release report so the blocked state is machine-readable.

## Evidence

[runtime-probed] calibration report probe. [source-verified] `calibration.ts:1333-1380`; `calibration-report.ts:1142-1150`; `release.ts:94-119`.
