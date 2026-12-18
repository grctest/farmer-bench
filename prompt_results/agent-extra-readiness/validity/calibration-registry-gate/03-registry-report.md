# Stage 3 — Registry report

Trace building the calibration report from claims; is a release verdict produced?

**Yes, a verdict is produced, and it does gate a release — but only as a process exit
code. The verdict is never persisted into the evidence artifact.**

## Mechanics

`src/farmbench/engine/calibration-registry.ts#buildCalibrationReport` (line 175):

1. `summarizeCalibrationClaims` counts total/low/medium/high/incomplete.
2. For each claim: source and confidence tallies, metadata gaps, and
   `claimBlockers` (missing-id, missing-source, estimate-source, low-confidence,
   out-of-band).
3. `status = blockers.length === 0 ? (medium > 0 ? 'provisional' : 'verified') : 'blocked'`
   (lines 205-210).
4. `publishable = status === 'verified' || status === 'provisional'` (line 214).

`#calibrationReleaseGate` (line 226) wraps the report:

- `report.publishable` → `{ ok: true, status: report.status }`.
- Otherwise, with `acceptProvisional: true` **and** no hard blockers (everything
  except `low-confidence`) → `{ ok: true, status: 'provisional-accepted' }`.
- Otherwise `{ ok: false, status: 'blocked' }`.

`CalibrationGateOptions.acceptProvisional` is the only weakening switch, and it cannot
clear missing id/source, estimate source or out-of-band blockers.

## Live callers

```
scripts/release.ts#RELEASE_COMMANDS['calibration-report'] (129-139)
  → bun run calibration:report -- --evidence-out dist/calibration-evidence.json
  → package.json "calibration:report" (line 40)
  → scripts/calibration-report.ts#runCalibrationReport (1382; entry at import.meta.main 1450)
  → #buildCalibrationRelease (1386)
  → engine/calibration-registry.ts#calibrationReleaseGate (1290 per buildCalibrationRelease)
```

`scripts/release.ts#runReleaseWorkflow` stops at the first non-zero step (lines
291-298), so a failed registry gate blocks the release workflow. There is **no**
engine tick, season attempt or tool caller; tests and this script are the only
consumers (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts`,
`tests/unit/engine/implementation-gaps-closure-phase5.test.ts`,
`tests/unit/scripts/calibration-report.test.ts`).

## Current verdict

The committed test `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:321-335`
asserts that the real catalog claims produce `status: 'blocked'`,
`publishable: false`, `calibrationReleaseGate(claims).ok === false`, and that
`acceptProvisional: true` yields `ok: true` with `status: 'provisional-accepted'`.
The calibration-report test (`tests/unit/scripts/calibration-report.test.ts:104-110`)
asserts `runCalibrationReport([]) === 1` and `runCalibrationReport(['--accept-provisional']) === 1`
for the full release, because the band gate still blocks.

So in the current tree the release workflow can never get past the calibration step
(see H-3).

## Findings

- **H-3 (High)** The release workflow is dead-ended at this step. Because
  `calibrationReleaseGate` is blocked by low-confidence claims and the band gate is
  blocked by three registered bands, `runCalibrationReport` returns 1; `release.ts`
  then breaks out of `RELEASE_COMMANDS`, so `validity-gates`, `publish`, `nightly`,
  `reference-check`, `golden`, `cli-help` and `smoke` never run. The docs describe the
  three red bands as deliberate, but do not state that the whole release sequence is
  consequently unreachable.
- **M-2 (Medium)** `runCalibrationReport` returns 0 under `--report-only` even when
  `release.ok` is false, and it still writes the `--evidence-out` artifact first
  (lines 1387-1407 write, 1442-1446 exit). No live caller passes `--report-only`
  today (only tests do), but it is a one-flag bypass of this gate.
- **M-1 (Medium)** The registry verdict is not in the artifact. `--evidence-out`
  writes `{ v8: { metrics, documented, accepted, rejected, acceptanceGate } }`
  (lines 1394-1400) but no `catalogGate` result and no `v8.blockers`. A downstream
  consumer cannot tell whether the registry path ran or what it decided.
- **L-4 (Low)** `calibrationReleaseGate` returns the reason "all calibration values
  meet the confidence gate" for a `provisional` (medium-confidence) report
  (lines 231-237). The status vocabulary also conflates medium confidence
  (`provisional`) with operator acceptance (`provisional-accepted`).
- **L-5 (Low)** `buildCalibrationRelease` calls `assertProvisionalCoverage` and
  `assertCalibrationBands` (lines 1264-1270) before building the report; a throw
  escapes `runCalibrationReport` (no try/catch) as a stack trace instead of a
  structured blocked report.
- **L-6 (Low)** `CombinedCalibrationRelease.status` is `ok ? catalogGate.status : 'blocked'`
  (line 1362), so it can only ever describe the registry gate; there is no status
  value for "band-blocked" or "paths disagree".

## What works

- The registry gate is fail-closed on hard blockers; `acceptProvisional` cannot
  clear them.
- `buildCalibrationReport` is actually consumed by a decision (`report.publishable`
  in the gate), not merely printed.
- The release workflow treats a non-zero calibration step as blocking.

## Probe substitute (live-caller chain)

```
scripts/release.ts#runReleaseWorkflow
  → RELEASE_COMMANDS['calibration-report']
  → scripts/calibration-report.ts#runCalibrationReport
  → #buildCalibrationRelease
  → engine/calibration-registry.ts#calibrationReleaseGate
  → #buildCalibrationReport → #claimBlockers
```

No `--seed` enters this chain: `collectCalibrationClaims` takes only a filesystem root.
