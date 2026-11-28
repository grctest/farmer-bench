# Stage 7 — Release attempt

`buildCalibrationRelease` under conflict must fail closed.

## What works

[runtime-probed] `bun run calibration:report -- --report-only` → `gate.ok=false`, `status:"blocked"`, 560 blockers; the report path does not publish anything and `--report-only` only suppresses the nonzero exit. Without that flag, `runCalibrationReport` returns 1 when `!release.ok` (`calibration-report.ts:1226-1229`).

## What is broken or missing for an AI agent

The verdict is not part of `scripts/release.ts#RELEASE_COMMANDS` (`release.ts:94-119`) or `bun run check` (`package.json:15`), so a staged release can proceed without it.

## How to fix it

Add `calibration:report` as a release step (or fold its verdict into V8 evidence) so the fail-closed result gates publication.

## Evidence

[runtime-probed] calibration report + exit behavior. [source-verified] `release.ts:94-119`; `package.json:15`; `calibration-report.ts:1226-1229`.
