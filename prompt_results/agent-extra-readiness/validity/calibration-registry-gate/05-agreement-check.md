# Stage 5 — Agreement check

Compare the two verdicts; is a disagreement surfaced rather than ignored?

**There is no agreement check.** The two verdicts are computed independently and
conjoined once, as a boolean, inside `buildCalibrationRelease`. No field, artifact or
gate records whether they agreed, which one blocked, or what the other one said.

## The only place the verdicts meet

`scripts/calibration-report.ts#buildCalibrationRelease` (lines 1351-1359):

```
ok =
  catalogGate.ok &&
  sourceCoverage.missing.length === 0 &&
  sourceBandCoverage.missing.length === 0 &&
  sourceBandCoverage.unknownExclusions.length === 0 &&
  sourceBandCoverage.redundantExclusions.length === 0 &&
  provisionalGap.untagged.length === 0 &&
  acceptanceGate.ok &&
  evidence.rejected.length === 0
```

That conjunction is the whole agreement mechanism. It is fail-closed for the combined
boolean, but it is silent:

- `CombinedCalibrationRelease.status` is `ok ? catalogGate.status : 'blocked'`
  (line 1362). When the band gate blocks, the status is just `blocked`; when the
  registry gate blocks and the band gate passes, it is also `blocked`. The two cases
  are indistinguishable in the status.
- `reason` is either `` `${catalogGate.reason}; ${acceptanceGate.reason}` `` (ok) or
  `` `${blockers.length} calibration release blocker(s)` `` (not ok, line 1363-1366).
  The registry gate's own reason and blocker reasons (e.g. `low-confidence`) are
  reduced to bare ids (`catalogGate.blockers.map(b => b.id)`, line 1325).
- The artifact written by `--evidence-out` contains no registry verdict at all
  (lines 1394-1400), only band metrics plus `acceptanceGate`.
- There is no shared id space: registry claim ids are catalog paths and
  `source-register:<constantId>`, while band ids are calibration band names. A claim
  cannot be joined to a band even for manual review.

## The test named "registry and band verdicts agree" does not test this

`tests/unit/validity/calibration.test.ts:205-233` asserts that
`calibrationAcceptanceGate(...).blockerReconciliation.registered` equals the three
`CALIBRATION_ACCEPTANCE_BLOCKERS` ids and that the gate blocks. That is the band
path's internal blocker registry versus its own band results. It never invokes
`calibrationReleaseGate` or `buildCalibrationReport`, so the two-release-path
agreement the lens asks about has no test.

## Why the paths cannot disagree *inside the script* but can in evidence

Inside `buildCalibrationRelease` the conjunction prevents a pass under conflict. The
disagreement becomes real downstream because only one path is persisted:

- The registry verdict lives in an exit code (`runCalibrationReport`, lines 1442-1446)
  and dies with the process.
- The band verdict lives in `dist/calibration-evidence.json` and is re-evaluated by V8
  later, from a file that may be stale or hand-supplied.

So a later V8 run can pass while a fresh registry gate would block (or vice versa:
a fresh acceptance gate would block while V8 passes on a stale waiver). That is the
H-1 scenario in [04-band-report.md](04-band-report.md).

## Findings

- **H-2 (High)** The two ledgers are never cross-validated (incompatible
  `CalibrationBand` types; claim band metadata unreachable). Agreement is only the
  final conjunction.
- **L-6 (Low)** No status or field expresses "paths disagree"; `status` reflects only
  the registry gate.
- **M-1 (Medium)** The persisted artifact omits the registry verdict, so the
  disagreement is not reviewable after the fact.

## What works

- A combined release cannot be `ok` while either gate is false in the same process.
- `evidence.rejected` (band deviations without an accept review) is also required to
  be empty, so a rejected deviation cannot be masked by a lenient `acceptanceGate`.

## Probe substitute (live-caller chain)

```
scripts/calibration-report.ts#buildCalibrationRelease
  ├─ engine/calibration-registry.ts#calibrationReleaseGate  → catalogGate
  └─ validity/calibration.ts#calibrationAcceptanceGate      → acceptanceGate
  → ok = catalogGate.ok && … && acceptanceGate.ok && evidence.rejected.length === 0
```

No caller compares `catalogGate` and `acceptanceGate` field by field, and neither is
serialized together.
