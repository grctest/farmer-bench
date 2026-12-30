# 07 — Release attempt

**Loop stage:** run `scripts/calibration-report.ts#buildCalibrationRelease` under the conflict; does the artifact fail closed, or does the weaker path win?

## The conflict

- Registry gate: **blocked** — `calibrationReleaseGate(claims)` → `ok:false`, `status:'blocked'`,
  `238 hard calibration blocker(s) cannot be provisionally accepted` (592 report blockers).
- Band gate: blocked today, but trivially green if the two missing market-analyst observations existed
  (90/90 in-band probe → `acceptanceGate.ok: true`).

## `buildCalibrationRelease` under the conflict

`buildCalibrationRelease` (1319) combines both gates at lines 1430–1443:

```ts
const ok =
  catalogGate.ok &&
  sourceCoverage.missing.length === 0 &&
  sourceBandProblems.length === 0 &&
  provisionalGap.untagged.length === 0 &&
  acceptanceGate.ok &&
  evidence.rejected.length === 0 &&
  claimBandFailures.length === 0;
...
registryStatus: catalogGate.status,
acceptanceStatus: acceptanceGate.status,
agreement: calibrationGateAgreement(catalogGate.ok, acceptanceGate.ok),
```

So the combined function itself **fails closed**: any registry block forces `ok:false` and
`agreement:'registry-blocked'`. Live run of the real function today:

```
buildCalibrationRelease([]) →
  ok:false, status:'blocked',
  registryStatus:'blocked', acceptanceStatus:'blocked',
  agreement:'both-blocked', 600 blockers
```

## But the artifact does not reach the release decision

1. The release workflow (`scripts/release.ts:128–142`) calls the script with
   `--report-only --evidence-out dist/calibration-evidence.json`.
2. That flag combination **throws** at `scripts/calibration-report.ts:1497–1505`:
   ```
   EXIT=1
   error: --report-only is for console inspection and cannot write --evidence-out evidence
   ```
   No `dist/calibration-evidence.json` is created. The release workflow stops at
   `blockedBy: 'calibration-report'`.
3. Suppose the throw were removed and `--report-only` remained: `runCalibrationReport` returns 0
   regardless of `release.ok`, and the only material handed to later steps is
   `release.evidence.metrics` (V8 reads metrics only). The `registryStatus` / `agreement` fields are
   dropped by `parseCalibrationEvidence` and are not on `ValidityEvidence.v8`.

## Does the weaker path win?

Yes, at the level that matters: **if the band metrics are green, V8 passes regardless of the
registry verdict** (probe: synthetic 90/90 in-band → `V8 pass=true`, `registryStatus: blocked`).
`buildCalibrationRelease` would still print `ok:false`, but nothing in `evaluateValidityGates`,
`evaluatePublicationGate`, or the `validity:gates --collect` path acts on that `ok`.

## Verdict

**The combined report fails closed; the release path does not use it.** Under a registry-blocked /
band-green conflict the publication gate would accept the weaker band path, and in the current tree
the release workflow additionally fails hard at the `--report-only` conflict before any check runs.

## Evidence

- `source-verified`: `scripts/calibration-report.ts#buildCalibrationRelease` (1319, 1430–1443); `runCalibrationReport` (1463, 1497–1505); `scripts/release.ts:128–142`; `src/farmbench/validity/gates.ts` (290, 651); `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (609).
- `runtime-probed`: `bun run scripts/calibration-report.ts` (exit 1), `--report-only` (exit 0), `--accept-provisional` (exit 1), `--report-only --evidence-out` (exit 1 throw); `/tmp/probe2.ts` (V8 pass under blocked registry).
