# 06 — Calibration gate

## Scope

Does `calibrationAcceptanceGate` turn calibration band dispositions into a
publish decision?

## Source trace

- `calibrationAcceptanceGate` (`src/farmbench/validity/calibration.ts:1421`)
  returns `{ ok, status, reason, blockers, blockerRegistry, blockerReconciliation }`.
  It blocks on `missing-observation`, `incompatible-units`, unreviewed
  documented deviations, and open rows in `CALIBRATION_ACCEPTANCE_BLOCKERS`.
- Its only production caller is
  `scripts/calibration-report.ts#buildCalibrationRelease` (`:1369`), which folds
  `acceptanceGate.ok` into the report's `ok` and prints it in JSON.
- `runCalibrationReport` (`scripts/calibration-report.ts:1487`) returns exit 1
  when `!reportOnly && !release.ok`.

## Runtime probe

`bun run calibration:report -- --evidence-out /tmp/cal.json` → exit 1:

```json
{
  "status": "blocked",
  "gate": { "ok": false, "reason": "600 calibration release blocker(s)" },
  "acceptanceGate": {
    "ok": false,
    "status": "blocked",
    "reason": "2 calibration band(s) lack usable evidence",
    "blockers": [
      "market-analyst-accuracy: missing observation",
      "market-analyst-bias: missing observation"
    ]
  },
  "agreement": "both-blocked"
}
```

## Is this decision wired into publication?

- **Directly, no.** `parseCalibrationEvidence` (`src/farmbench/validity/evidence.ts:609`)
  reads only `v8.metrics` (plus optional `blockers`); it ignores the emitted
  `acceptanceGate`, `registryGate` and `agreement`. The V8 gate
  (`src/farmbench/validity/gates.ts#evaluateCalibration`, `:1172`) re-derives
  band outcomes from the emitted observations and `CALIBRATION_ACCEPTANCE_BLOCKERS`.
- **Indirectly, yes.** `calibration-report` exit code is a release command, and
  V8 is an always-evaluated gate in `validityReleaseReport`. The same missing
  observations therefore block at either layer.
- The gate's early-return on `missing-observation` hides other documented
  deviations from `acceptanceGate.blockers` (only 2 shown while the combined
  report lists 600); the `ok:false` verdict is still correct.

## Release-path break

`scripts/release.ts:128–142` invokes this script as
`calibration:report -- --report-only --evidence-out dist/calibration-evidence.json`.
`runCalibrationReport` rejects that combination with a thrown error
(`scripts/calibration-report.ts:1497–1505`), confirmed at runtime: exit 1 and no
evidence file. Dropping `--report-only` instead makes the script exit 1 because
calibration is blocked, which also stops the release. The release needs a
report-only mode that writes evidence without making the script's exit code the
verdict (V8 decides). See F-02.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **band gate produces a real blocked decision and V8 recomputes it,
  but the release command that should emit its evidence throws.**
