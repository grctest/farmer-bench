# Stage 2 — Claim inventory

Registry calibration claims must actually be collected.

## What works

`collectCalibrationClaims` (`scripts/calibration-report.ts:167-…`) walks the catalog data directory, and `collectSourceRegisterClaims()` adds source-register rows; `buildCalibrationRelease` concatenates both (`:1076-1079`). `summarizeCalibrationClaims` (`calibration-registry.ts:158-172`) counts low/medium/high/incomplete claims.

## What is broken or missing for an AI agent

[runtime-probed] the canonical report produced 560 blockers including many `animals/animals.json:$.animals[n]` claim ids, so claims are genuinely collected and evaluated. `calibrationClaimComplete` (`:103-110`) rejects empty/estimate/low-confidence claims.

## How to fix it

No claim-collection defect. Consider deduplicating repeated blocker ids so the report is readable for an agent.

## Evidence

[runtime-probed] calibration report probe. [source-verified] `calibration-report.ts:167-251,1076-1079`; `calibration-registry.ts:103-172`.
