# Stage 7 — Release attempt

## Intended contract

`lat.md/scripts-and-tooling.md#Calibration and release:25-29` pairs `scripts/calibration-report.ts#runCalibrationReport` with `scripts/release.ts#runReleaseWorkflow`. The persona must run `#buildCalibrationRelease` under the conflict and ask whether the artifact fails closed or the weaker path wins.

## What works

- Default invocation fails closed: `bun scripts/calibration-report.ts` → **exit 1**, `status:'blocked'`, `gate.ok:false`, 497 blockers. `bun scripts/calibration-report.ts --report-only` → exit 0 with the same blocked verdict, which is the intended non-gating inspection mode. Live chain: `#runCalibrationReport:1166` → `#buildCalibrationRelease:1059` → `catalogGate`/`acceptanceGate` AND at 1136-1144 → exit decision at 1224-1229.

## What is broken or missing for an AI agent

- **`--accept-provisional` makes the weaker path win and emits a self-contradictory artifact.** `src/farmbench/engine/calibration-registry.ts#calibrationReleaseGate:238-245` converts any blocked report into `{ok:true, status:'provisional-accepted'}` with all 497 blockers still attached. `scripts/calibration-report.ts#buildCalibrationRelease:1075-1077` feeds that flag from argv into `catalogGate`, and at 1147 sets the release `status` from `catalogGate.status`. Probe:
  - `bun scripts/calibration-report.ts --accept-provisional` → **exit 0**, `status:'provisional-accepted'`, top-level `gate.blockerCount: 0`, reason `'operator accepted a provisional calibration report; 4 documented out-of-band deviation(s)'`;
  - the **same artifact** embeds `report.status:'blocked'`, `report.publishable:false`, `report.blockers.length:497`.
  - Direct probe: `calibrationReleaseGate(claims,{acceptProvisional:true}).ok:true` with 497 blockers; `buildCalibrationRelease(['--report-only','--accept-provisional']).ok:true` with `blockerCount:0` and embedded blocked report.
- Unlike band deviation waivers (`src/farmbench/validity/calibration.ts#deviationReviewFor:1441`), the provisional override is a bare CLI flag: no scope, no owner, no observed range, no expiry, no audit record. It bypasses the `low-confidence`, `missing-source`, `estimate-source` and `out-of-band` blockers wholesale.
- **No release path actually consumes the result.** `scripts/release.ts#RELEASE_COMMANDS:28-41` has no calibration step; `runReleaseWorkflow:44-82` and `writeReleaseJson:100-131` write `dist/release.json` without any calibration verdict. `farmbench --help` (probed) has no publish/calibration command. So the gate cannot withhold a real artifact.

## How to fix

1. Remove the blanket `acceptProvisional` bypass, or scope it to the same review contract as `CALIBRATION_DEVIATION_REVIEWS`: require a `{bandId/claimId, owner, issue, observedMin/Max, expiresOn}` waiver and refuse it for hard blockers (`missing-id`, `missing-source`, `estimate-source`).
2. Keep all blockers in the top-level payload (`blockerCount` must equal `blockers.length`) and add `agreement.ok` to the `ok` computation; never set `ok:true` while `report.publishable === false`.
3. Insert a `calibration` step into `RELEASE_COMMANDS` before `golden`, gate `writeReleaseJson` on `result.ok`, and add a `farmbench calibration publish` command that refuses to emit unless a fresh, non-overridden report is publishable.
