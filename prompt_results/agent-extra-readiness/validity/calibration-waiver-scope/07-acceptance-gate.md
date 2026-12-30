# 07 — Acceptance gate

**Loop stage:** trace the aggregate acceptance decision; is any improperly waived band rejected?

## Two gates, one verdict

1. **Band acceptance gate** — `calibration.ts#calibrationAcceptanceGate` (1421):
   - fails on any `missing-observation` or `incompatible-units`;
   - fails on any `documented` deviation whose `deviationReviewFor(...)?.decision !== 'accept'`;
   - fails on any open `CALIBRATION_ACCEPTANCE_BLOCKERS` entry unless the band is already blocked;
   - returns `ok: false` (fail closed) on any of the above.
   - **Live caller:** `scripts/calibration-report.ts:1369`, whose `ok` is ANDed into `release.ok` (lines 1431–1438) together with `evidence.rejected.length === 0`.
2. **V8 validity gate** — `gates.ts#evaluateCalibration` (1172), called from `evaluateValidityGates` (566) for `evidence.v8`:
   - requires every published band exactly once, with raw `observed`/`unit`/`disposition`;
   - recomputes `withinBand` from physics;
   - passes an out-of-band metric only when `waiverAccepted(metric)` is true (band + source + range + expiry re-checked);
   - treats `CALIBRATION_ACCEPTANCE_BLOCKERS` as an independent hold.

The publication gate (`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`) requires every returned gate to pass; V8 fails closed.

## Observed acceptance on the current tree

`bun run scripts/calibration-report.ts` output:

- `acceptanceStatus: blocked`, `agreement: both-blocked`
- `acceptanceGate.ok: false`, blockers: `market-analyst-accuracy: missing observation`, `market-analyst-bias: missing observation`
- `evidence.accepted`: `soil-ph-optimum`, `soybean-planting-loss-late`
- `evidence.rejected`: `waterlogging-onset`, `flowering-heat-onset`
- V8 gate on the emitted metrics: `pass: false`, evidence `open acceptance blockers: waterlogging-onset,market-analyst-accuracy,market-analyst-bias; outside calibration bands: flowering-heat-onset`

## Diagnostic seam: early return hides documented deviations

`calibrationAcceptanceGate` returns immediately when any band is `missing-observation` or `incompatible-units` (calibration.ts:1439–1450), **before** it evaluates the `documented` deviations. On the current tree the gate's `blockers` array contains only the two missing observations, not the two unreviewed deviations (`waterlogging-onset`, `flowering-heat-onset`). The `ok` verdict is still `false`, so this does not let a bad waiver pass — it only under-reports blockers in the gate's own `blockers` field.

## Verdict for this stage

**The aggregate gate fails closed and rejects improperly waived bands.** Minor diagnostic gap in `calibrationAcceptanceGate.blockers`.

## Evidence

- `source-verified`: `calibration.ts#calibrationAcceptanceGate` (1421–1480), `gates.ts#evaluateCalibration` (1172–1290), `publish-gate.ts#evaluatePublicationGate`.
- `runtime-probed`: calibration report JSON; V8 probe outputs.
