# 06 — Skip probe

**Loop stage:** omit the artifact one path consumes and see whether the other path still publishes.

## What each path consumes

| Path | Consumes | Skips when omitted |
|---|---|---|
| Registry (`calibrationReleaseGate`) | `CalibrationClaim[]` built from catalog + `SOURCE_REGISTER` | — it does not read any band artifact |
| Band/V8 (`evaluateCalibration`) | `v8.metrics` emitted by `--evidence-out` | `registryGate`, `agreement` (dropped by `parseCalibrationEvidence`) |

The registry path requires no artifact from the band path; the band path requires the registry path's status nowhere. That asymmetry is the seam.

## Probe A — drop the registry verdict from the V8 artifact

The CLI emits `v8.registryGate` and `v8.agreement`. I fed the emitted shapes to `parseCalibrationEvidence` and `evaluateValidityGates`:

| Input to `parseCalibrationEvidence` | Output | V8 |
|---|---|---|
| artifact with `registryGate: {status: 'blocked'}`, `agreement: 'both-blocked'` | 90 metrics only; keys absent | `pass: false`, reason from bands/missing observations |
| same artifact with `registryGate` flipped to `'verified'`, `agreement: 'both-pass'` | identical 90 metrics | **identical `pass: false`** |

Flipping the registry verdict changes nothing in V8 — it is invisible to the gate.

## Probe B — the weaker path winning

With a synthetic set of 90 in-band observations (midpoint of each band, `evaluateCalibrationBands` returns 90/90 `pass`, `calibrationEvidence.rejected = []`):

```
V8 evaluateValidityGates: pass = true
registryStatus:           blocked (592 blockers, 238 hard)
```

So if the band acceptance side were green, the publication path would pass V8 and publish while the registry gate would still reject the same season. The registry artifact is skippable by the band path.

## Probe C — the real release command is broken before either check runs

`scripts/release.ts:128–142` builds the calibration step as:

```ts
command: ['bun','run','calibration:report','--',
  '--report-only','--evidence-out', CALIBRATION_EVIDENCE_ARTIFACT]
```

Live run of exactly those flags:

```
EXIT=1
error: --report-only is for console inspection and cannot write --evidence-out evidence
  at runCalibrationReport (scripts/calibration-report.ts:1502)
```

No `dist/calibration-evidence.json` is created, so the subsequent
`validity:gates --collect --calibration-evidence dist/calibration-evidence.json`
has nothing to read. The release workflow would stop at `blockedBy: 'calibration-report'`.

## Verdict

**The skip is real: omitting the registry artifact does not stop the band path from publishing (V8 passes with all bands green), and the band artifact is currently never produced because the release command throws.** The registry gate is effectively advisory in the release workflow.

## Evidence

- `runtime-probed`: `/tmp/probe-calibration-registry-gate.ts` (parse drops registry/agreement), `/tmp/probe2.ts` (synthetic all-pass → V8 true under blocked registry), exact `--report-only --evidence-out` CLI invocation → exit 1 throw.
- `source-verified`: `scripts/release.ts:128–142`; `scripts/calibration-report.ts:1497–1505`; `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (609); `src/farmbench/validity/gates.ts` (290, 651).
