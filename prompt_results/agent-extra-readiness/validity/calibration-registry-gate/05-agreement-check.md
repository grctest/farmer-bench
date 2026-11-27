# Stage 5 — Agreement check

## Intended contract

The audit lens asks whether registry claims and band acceptance **agree on release status** and whether disagreement is surfaced rather than ignored. `lat.md/design-decisions.md#Evidence over claims:37-41` says publication requires collected artifacts, not prose assertions.

## What works

- `scripts/calibration-report.ts#buildCalibrationRelease:1136-1144` refuses to set `ok:true` unless the registry gate, source coverage, band coverage, provisional register, band acceptance gate, and evidence rejection list all pass. Under default flags the shipped conflicting artifacts produce `ok:false`, `status:'blocked'`, 497 blockers — the **combined** gate does fail closed on this season.

## What is broken or missing for an AI agent

- **The two verdicts disagree on the shipped season and nothing surfaces an "agreement" result.** Probe: registry `status: blocked`, `publishable:false`, 497 blockers (308 low-confidence claims); band `ok:true`, `status:'documented'` (84 pass, 4 waived). `CombinedCalibrationRelease` (calibration-report.ts:1039-1056) stores both but defines no comparison; the CLI output prints them side by side with no explicit disagreement flag.
- **The disagreement is lost at the V8 publication boundary.** `--evidence-out` writes band metrics only (calibration-report.ts:1176-1189), so `evaluateValidityGates` sees V8 pass with 88 metrics while the registry blocks. Probe: `v8ValidityGateFromBandOnlyEvidence.v8Result.pass: true`; `resultsPassing: ['V8']`. This is the weaker path winning: one path publishes while the other would reject the same season.
- The reverse direction is also reachable in isolation: probe `calibrationReleaseGate([]).ok:true` while `evaluateCalibrationBands(CALIBRATION_BANDS, [])` + `calibrationAcceptanceGate(...)` blocks with 88 missing-observation blockers. Each gate can publish while the other rejects; only the ad-hoc AND in `buildCalibrationRelease` prevents it, and that AND is not used by V8 or by the release workflow.

## How to fix

1. Add an explicit `agreement: {ok, registryStatus, bandStatus, reason}` to `CombinedCalibrationRelease`, computed at calibration-report.ts:1145, and include it in both the CLI JSON and `--evidence-out`.
2. Make `buildCalibrationRelease` set `ok = agreement.ok && ...` and emit a `DISAGREEMENT` blocker naming the divergent verdicts.
3. Require V8 to consume `agreement.ok`; add a regression test that a blocked registry plus passing bands yields V8 failure, and that passing registry plus missing observations yields V8 failure.
