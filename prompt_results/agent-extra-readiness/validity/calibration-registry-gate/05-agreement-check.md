# 05 — Agreement check

**Loop stage:** compare the two verdicts; is a disagreement surfaced rather than ignored?

## Agreement is computed and surfaced in one place

`scripts/calibration-report.ts#calibrationGateAgreement` (1284) is a pure truth table:

| `registryOk` | `acceptanceOk` | `agreement` |
|---|---|---|
| true | true | `both-pass` |
| false | true | `registry-blocked` |
| true | false | `band-blocked` |
| false | false | `both-blocked` |

It is called at line 1443 and published in the CLI JSON as `agreement`, and also written into the V8 evidence artifact under `v8.agreement` (lines 1517–1518). Runtime truth-table probe returned exactly those four strings.

## Live agreement

```
registryStatus:   blocked
acceptanceStatus: blocked
agreement:        both-blocked
combined ok:      false
```

This is signaled clearly on the console report.

## Where agreement is lost

The release path does **not** consume it:

1. `runCalibrationReport` writes `{ v8: { metrics, documented, accepted, rejected, acceptanceGate, registryGate: {status}, agreement } }`.
2. `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (609) reads only `metrics` and optional `blockers`; `registryGate` and `agreement` are dropped (runtime probe: `registryGate/agreement survive parse? false`).
3. `ValidityEvidence.v8` in `src/farmbench/validity/gates.ts` (290) is typed as `{ metrics, blockers? }`; there is no field for either.
4. `evaluateValidityGates` passes only `evidence.v8.metrics` to `evaluateCalibration` (line 651); the gate never sees the registry verdict.
5. `evaluatePublicationGate` surfaces `calibrationBlockers` read-only without consulting them in `allowed` (`src/farmbench/validity/publish-gate.ts:229, 252`).

Runtime evidence that this matters: a synthetic all-in-band metric set yields

```
V8: pass=true  "90 calibration metrics cover every published band inside its band"
registryStatus: blocked   (592 blockers, 238 hard)
```

So the two gates can disagree (`registry-blocked`) and the publication gate would still pass V8.

## Verdict

**Agreement is computed correctly and printed on the standalone report, but the release gate ignores it.** A disagreement (`registry-blocked` or `band-blocked`) is never rejected by `evaluateValidityGates`; the band verdict alone decides V8. The `--report-only` flag in `scripts/release.ts` makes even the CLI exit code blind to the registry verdict.

## Evidence

- `source-verified`: `scripts/calibration-report.ts#calibrationGateAgreement` (1284), `#buildCalibrationRelease` (1443, 1517–1518); `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (609); `src/farmbench/validity/gates.ts` (290, 651, 1172); `src/farmbench/validity/publish-gate.ts` (229, 252).
- `runtime-probed`: `/tmp/probe-calibration-registry-gate.ts`, `/tmp/probe2.ts` (parse drops agreement; synthetic V8 pass under blocked registry).
