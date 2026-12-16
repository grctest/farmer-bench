# Stage 6 - Skip probe

## Probe

Omit the artifact one path consumes and see whether the other path still
publishes. No provider/model call is involved; this is a source trace
(source-verified).

## Probe A - omit band observations

`buildDefaultCalibrationObservations` reads the checked-in
`scripts/data/calibration-evidence.json` at module load. If a band has no
observation, `evaluateCalibrationBand` returns `missing-observation`
(calibration.ts:1306-1313), and `calibrationAcceptanceGate` blocks
(calibration.ts:1426-1433). The registry path is unaffected but `ok` is false.
Result: **both paths cannot publish**.

## Probe B - omit the registry evidence (V8 export)

`validity:gates --collect --calibration-evidence <file>`: if the file is
omitted, `v8` is absent, `evaluateValidityGates` renders V8 as `missing()`
(gates.ts:548-553), and publication fails. The registry path alone cannot
publish.

## Probe C - registry rejects, band passes

Set `catalogGate.ok = false` by marking one claim low-confidence with no
`--accept-provisional`: `ok` is false and the script exits 1
(calibration-report.ts:1442-1447), so the release stops even though
`acceptanceGate.ok` could be true. **The weaker path does not win.**

## Probe D - band rejects, registry passes

`acceptanceGate.ok = false` makes `ok` false. Again both must pass.

## Verdict

Within the script, neither path can publish while the other rejects. The only
asymmetry is downstream: only the band verdict reaches the V8 evidence.
