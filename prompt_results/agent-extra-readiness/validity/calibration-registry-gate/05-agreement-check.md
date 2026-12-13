# Stage 5 - Agreement check

Compare the two verdicts; is a disagreement surfaced rather than ignored?

## Where they agree

`scripts/calibration-report.ts#buildCalibrationRelease`:

- `catalogGate = calibrationReleaseGate(claims, ...)` (`:1290-1292`)
- `acceptanceGate = calibrationAcceptanceGate(acceptanceResults)` (`:1310`)
- `ok = ... && catalogGate.ok && ... && acceptanceGate.ok && evidence.rejected.length === 0` (`:1351-1361`)

So a disagreement inside this script forces `ok: false`; neither path can publish alone. The report prints `gate.ok`, `acceptanceGate` and `deviationReviews` beside each other (`:1410-1445`), and `runCalibrationReport` exits 1 on `!ok` (`:1442-1448`).

## Where they do not agree

The publication path is separate:

- `src/farmbench/validity/gates.ts#evaluateCalibration` (`:906-927`) takes only `{id, withinBand, waived}`.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`:62-80`) decides `allowed` from the gate report and verifiers; registry evidence is not an input, and `calibrationBlockers` is surfaced but not consulted (`:95,118-121`).
- `scripts/validity-gates.ts#runCollection` accepts `--calibration-evidence` and parses only the V8 metrics (`scripts/validity-gates.ts:593-604`; `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` `:521-562`), discarding `acceptanceGate` and any registry data in the file.

Therefore: `farmbench validity <evidence.json>` can approve while `calibrationReleaseGate` would reject the same season.

## What works

Within the calibration script the AND is correct and the verdicts are both printed.

## What is broken or missing for an agent

1. No explicit disagreement record: the artifact does not say "registry says X, band says Y"; it only exposes the combined `ok` and separate blocker lists.
2. The publication path drops the registry verdict entirely (High finding CR-01).

## How to fix

- Add `agreement: {registry, band, agree}` to the calibration artifact.
- Carry the combined verdict into `ValidityEvidence.v8` and require it in `evaluateCalibration`.

## Evidence class

Source-verified. Runtime not re-probed.
