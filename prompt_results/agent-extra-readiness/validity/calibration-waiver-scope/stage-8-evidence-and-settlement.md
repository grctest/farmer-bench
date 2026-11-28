# Stage 8 — Evidence and settlement

A fixed-seed 365-day year must produce observable evidence that waivers respect scope.

## What works

`calibrationEvidence` (`calibration.ts:1538-1588`) produces `{metrics, documented, accepted, rejected}`; V8 consumes `{id, withinBand, waived}` (`gates.ts:134-141,487-508`). `--evidence-out` writes these metrics (`calibration-report.ts:1177-1195`).

## What is broken or missing for an AI agent

The evidence is produced by a script with no live in-season caller, and the `withinBand`/`waived` split is not projected to any agent tool. A season run does not itself produce scope evidence.

## How to fix it

Wire `calibrationEvidence` into `collectAutomatedValidityEvidence` V8 and expose the accepted/rejected ids in a read-only tool.

## Evidence

[source-verified] `calibration.ts:1538-1588`; `evidence.ts:205-239`; `calibration-report.ts:1177-1195`. [runtime-probed] calibration report accepted/rejected lists.
