# Stage 7 - Acceptance gate

## Aggregate decision

`calibrationAcceptanceGate` (calibration.ts:1416-1485) returns
`{ok, status, reason, blockers, blockerRegistry, blockerReconciliation}`:

1. missing-observation and incompatible-units block immediately.
2. documented deviations block unless a scoped accept review is found.
3. registered acceptance blockers (`CALIBRATION_ACCEPTANCE_BLOCKERS`) block
   even when a review would accept the deviation - the registry is the second
   ledger (1454-1460).
4. otherwise ok, with status `documented` or `pass`.

## Is any improperly waived band rejected?

Within the gate: yes. The three-way interaction is correct - a review cannot
waive a registered blocker, and the reconciliation reports registered,
unregistered and stale bands.

## Consumers

- `scripts/calibration-report.ts#buildCalibrationRelease` includes
  `acceptanceGate.ok` in its `ok` (calibration-report.ts:1351-1359), and
  `runCalibrationReport` exits 1 unless `--report-only`
  (calibration-report.ts:1442-1447). In `RELEASE_COMMANDS` the step has no
  `--report-only`, so a bad waiver blocks the release process.
- `calibrationAcceptanceGate` is **not** exported through the ops validity
  barrel (grep of `src/farmbench/public/ops-validity.ts` finds no match) and is
  not consulted by `validityReleaseReport`; V8 sees only the exported metrics.
