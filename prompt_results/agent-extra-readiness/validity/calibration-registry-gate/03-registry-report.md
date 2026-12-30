# 03 — Registry report

**Loop stage:** trace building the calibration report from claims; is a release verdict produced?

## Live chain

```
bun run calibration:report
  └─ scripts/calibration-report.ts#runCalibrationReport (1463)
       └─ #buildCalibrationRelease (1319)
            ├─ collectCalibrationClaims() + collectSourceRegisterClaims()   → 357 claims
            ├─ buildCalibrationReport(claims)                               → report (192)
            ├─ calibrationReleaseGate(claims, {acceptProvisional})          → registry verdict (245)
            ...
```

`calibrationReleaseGate` is no longer a zero-caller symbol: its live caller is `scripts/calibration-report.ts:1349` (plus `tests/unit/engine/land-auctions-rent-renegotiation.test.ts`, `tests/unit/scripts/calibration-report.test.ts`). The prior placeholder finding is stale.

## `buildCalibrationReport` verdict (runtime probe)

| Metric | Value |
|---|---|
| `summary.total` | 357 |
| `summary.low / medium / high` | 354 / 3 / 0 |
| `summary.incomplete` | 355 |
| `status` | **blocked** |
| `publishable` | **false** |
| `blockers` length | 592 |

Blocker reason histogram (from `claimBlockers`):

| Reason | Count |
|---|---|
| `low-confidence` | 354 |
| `estimate-source` | 221 |
| `missing-source` | 17 |

`summarizeCalibrationClaims` (175) also counts 355 incomplete because `calibrationClaimComplete` (104) rejects `low` confidence and `estimate` sources.

## `calibrationReleaseGate` verdict (runtime probe)

| Call | `ok` | `status` | `reason` |
|---|---|---|---|
| `calibrationReleaseGate(claims)` | false | blocked | `238 hard calibration blocker(s) cannot be provisionally accepted` |
| `calibrationReleaseGate(claims, { acceptProvisional: true })` | false | blocked | same (238 hard blockers) |

The provisional path can only clear `low-confidence`; the 221 `estimate-source` and 17 `missing-source` blockers are hard, so the registry gate is structurally **permanently blocked** on the current catalog.

## Is this verdict consumed by a decision?

- In the standalone CLI (`bun run calibration:report`), yes: `runCalibrationReport` returns 1 when `release.ok` is false and `--report-only` is absent.
- In the release workflow, **no**: `scripts/release.ts:137` runs the command with `--report-only`, which forces the exit code to 0; and as of this tree that combination with `--evidence-out` throws (see [06-skip-probe.md](06-skip-probe.md) / [07-release-attempt.md](07-release-attempt.md)).
- No validity gate calls `calibrationReleaseGate`, `buildCalibrationReport`, or reads its status.

## Claim↔band join (inside `buildCalibrationRelease`)

`buildCalibrationRelease` joins claims to band results at lines 1375–1397. Live output produces 3 `claimBandFailures`, but the join is mis-keyed:

```
claim source-register:waterlogging-wfps-threshold band flowering-heat-onset is out of band without an accepted review
claim source-register:flowering-heat-threshold-c band flowering-heat-onset is out of band without an accepted review
claim source-register:market_analyst band market-analyst-bias is out of band without an accepted review
```

`bandByTestId` is a `Map` built by `.map(band => [band.testId, band])`; duplicate testIds overwrite, keeping the **last** band. 17 testIds are shared by 2–7 bands (`stress-threshold-band`, `harvest-drydown-band`, `timing-curve-band`, …), so `waterlogging-*` claims are attributed to `flowering-heat-onset`. The fallback `CALIBRATION_BANDS.find(candidate => candidate.sourceId === claim.id)` can never match because `claim.id` is `source-register:<constantId>` and no band's `sourceId` equals a constant id. See [findings-and-fixes.md](findings-and-fixes.md) F-03.

## Verdict

**The registry report is live and produces a clear fail-closed verdict, and it is blocked permanently on the current catalog.** But the verdict does not gate the release path, and its claim↔band attribution names the wrong bands.

## Evidence

- `source-verified`: `calibration-registry.ts#buildCalibrationReport` (192), `#calibrationReleaseGate` (245), `#claimBlockers` (120), `scripts/calibration-report.ts#buildCalibrationRelease` (1319, 1348–1360, 1375–1397).
- `runtime-probed`: `/tmp/probe-calibration-registry-gate.ts` and `/tmp/probe2.ts`; `bun run scripts/calibration-report.ts` (exit 1, 600 blockers).
