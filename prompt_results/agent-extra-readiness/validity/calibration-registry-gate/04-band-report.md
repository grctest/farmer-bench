# 04 — Band report

**Loop stage:** trace the band-acceptance path; does it produce an independent release verdict?

## Live chain

```
scripts/calibration-report.ts#buildCalibrationRelease (1358–1370)
  ├─ buildDefaultCalibrationObservations(root)      → 90 modeled observations
  ├─ evaluateCalibrationBands(CALIBRATION_BANDS, obs) → 90 band results
  ├─ calibrationAcceptanceGate(results)             → acceptance verdict
  └─ calibrationEvidence(results, reviews)          → V8 metric rows

release workflow (scripts/release.ts → scripts/validity-gates.ts --collect --calibration-evidence)
  └─ parseCalibrationEvidence(artifact)             → metrics only (evidence.ts:609)
       └─ evaluateValidityGates({ v8: { metrics } }) → evaluateCalibration (gates.ts:1172)
```

The band path is genuinely independent of the registry path: it computes its own observations, its own band dispositions, and its own publish decision.

## Live verdict (runtime probe)

| Metric | Value |
|---|---|
| bands in `CALIBRATION_BANDS` | 90 |
| `pass` | 84 |
| `documented` | 4 |
| `missing-observation` | 2 |
| `incompatible-units` | 0 |
| `calibrationAcceptanceGate.ok` | **false** |
| `status` | **blocked** |
| `acceptanceGate.blockers` | `market-analyst-accuracy: missing observation`, `market-analyst-bias: missing observation` |
| `evidence.accepted` | 2 |
| `evidence.rejected` | 2 (`waterlogging-onset`, `flowering-heat-onset`) |

The V8 gate consumes those metrics:

```
V8 pass: false
evidence: open acceptance blockers: waterlogging-onset,market-analyst-accuracy,market-analyst-bias;
          outside calibration bands: flowering-heat-onset
```

## Independence check

`evaluateCalibrationBands` and `calibrationAcceptanceGate` never read `CalibrationClaim`, `buildCalibrationReport`, or `calibrationReleaseGate`. The only place the two paths meet is `buildCalibrationRelease`'s combined status and the (ignored) `registryGate` field in the emitted evidence (see [05-agreement-check.md](05-agreement-check.md)).

## Verdict

**Yes — the band path produces an independent release verdict and fails closed today.** Note that the acceptance gate short-circuits on missing observations and does not emit the documented deviation blockers in `acceptanceGate.blockers` (they only appear in `evidence.rejected`); the verdict is still `blocked`.

## Evidence

- `source-verified`: `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` (1421), `#calibrationEvidence` (1666), `#evaluateCalibrationBands`; `src/farmbench/validity/gates.ts#evaluateCalibration` (1172).
- `runtime-probed`: `/tmp/probe-calibration-registry-gate.ts`; `bun run scripts/calibration-report.ts --report-only` (exit 0, `acceptanceStatus: blocked`).
