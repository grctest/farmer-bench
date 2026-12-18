# Stage 7 — Release attempt

Run `scripts/calibration-report.ts#buildCalibrationRelease` under the conflict; does
the artifact fail closed, or does the weaker path win?

The "run" is a static trace of the two conflict shapes; no simulation or test was
executed.

## Conflict A — registry gate blocked, band gate passing

Constructed state: a source-register claim with `confidence: 'low'` (the default
catalog has many) while every band is inside its band or waived.

- `calibrationReleaseGate(claims)` → `ok: false`, `status: 'blocked'`
  (engine/calibration-registry.ts:253-261).
- `calibrationAcceptanceGate(results)` → `ok: true` if no missing/incompatible,
  every documented deviation is accepted and no registered blocker is open.
- `buildCalibrationRelease.ok` → **false** (conjunction, scripts/calibration-report.ts:1351-1359).
- `runCalibrationReport` → exit 1 (1442-1446).
- `release.ts` stops (291-298).

With `--accept-provisional`, the registry gate returns ok (only low-confidence
blockers), but `CombinedCalibrationRelease.status` becomes
`'provisional-accepted'` and the release still requires the band gate. **This conflict
fails closed.**

## Conflict B — band gate blocked, registry gate passing

Constructed state: all claims high confidence with sources, but `waterlogging-onset`
is out of band with no accept review, or `market-analyst-*` is missing.

- `calibrationReleaseGate` → `ok: true`, `status: 'verified'`.
- `calibrationAcceptanceGate` → `ok: false` (unreviewed deviation / registry blocker /
  missing observation).
- `buildCalibrationRelease.ok` → **false**; `status` → `'blocked'`.
- `runCalibrationReport` → exit 1.

**This conflict fails closed too.**

## Conflict C — the persisted-evidence conflict

This is where the weaker path wins. Generate the artifact while a waiver is valid,
then evaluate after it expires:

```
calibrationReport (day X, waiver valid)  → dist/calibration-evidence.json
validity:gates --collect (day Y > expiry) → parseCalibrationEvidence → V8
```

- `calibrationEvidence` stamped `waived: true` on day X (validity/calibration.ts:1678-1690).
- V8 trusts `waived` (validity/gates.ts:1033-1041); it never calls
  `deviationReviewFor` with day Y.
- A fresh `calibrationAcceptanceGate(results)` on day Y would reject the expired
  waiver (calibration.ts:1625-1627).

**Result: V8 publishes while the acceptance gate would block.** The artifact does not
record when it was made, so nothing surfaces the disagreement. This is H-1.

## Today's tree

The calibration report is blocked in the current tree (see
[03-registry-report.md](03-registry-report.md)), so `release.ts` never reaches the
`validity-gates` step at all. The V8 conflict above is latent until the bands are
clean enough for the calibration step to exit 0.

## Findings

- **H-1 (High)** Stale-waiver artifact can publish through V8 while acceptance
  blocks.
- **H-3 (High)** Today the release workflow stops at the calibration step, so the
  release-attempt path is not runnable end-to-end.
- **M-2 (Medium)** `--report-only` turns the registry gate into a no-op for the exit
  code while still writing evidence.

## What works

- `buildCalibrationRelease` fails closed under both live conflicts (A and B) because
  `ok` is a conjunction of both gates.
- `acceptProvisional` cannot clear hard registry blockers and cannot touch the band
  gate.

## Probe substitute (live-caller chain)

```
scripts/release.ts#runReleaseWorkflow
  → RELEASE_COMMANDS['calibration-report'] → calibration:report → runCalibrationReport
      → buildCalibrationRelease → { calibrationReleaseGate, calibrationAcceptanceGate }
      → ok = catalogGate.ok && … && acceptanceGate.ok && evidence.rejected.length === 0
      → exit 0 only if ok (or --report-only)
  → RELEASE_COMMANDS['validity-gates'] → validity-gates.ts#runCollection
      → parseCalibrationEvidence → evaluateValidityGates → V8 → evaluatePublicationGate
```
