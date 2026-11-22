# Stage 3 — Registry report

## Intended contract

`lat.md/engine-support.md#Rules and calibration:41` names `src/farmbench/engine/calibration-registry.ts#CalibrationBand`; `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport:174` summarizes claims into `CalibrationReport` with a `status`, `publishable` boolean and fail-closed blockers. `#calibrationReleaseGate:225` is documented in code as a "fail-closed release gate".

## What works

- The report is computed and emitted through the public CLI: probe `bun scripts/calibration-report.ts --report-only` produced `summary: {total:310, low:308, medium:2, high:0, incomplete:309}`, `status: blocked`, and 497 blockers; `bySource`, `byConfidence` and `metadataGaps` are all present.
- `buildCalibrationReport` is consumed by a decision, not merely printed: live caller chain `scripts/calibration-report.ts#buildCalibrationRelease:1074` → `#report`, and `#calibrationReleaseGate:229` (engine) → `buildCalibrationReport`. `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:306,321,336` also exercise verified/out-of-band cases.

## What is broken or missing for an AI agent

- **`CalibrationClaim` is never validated against the band report's verdict.** The only deviation check is claim-local: `#claimBlockers:141-152` emits `out-of-band` only when the *claim itself* carries `band`, `measuredDeviationPct` and `band.tolerancePct`; all three are optional (`#CalibrationClaim:30-34`). `src/farmbench/engine/calibration-registry.ts` imports nothing from `src/farmbench/validity/calibration.ts`, so `CALIBRATION_BANDS`, `evaluateCalibrationBands`, `calibrationAcceptanceGate` and `deviationReviewFor` cannot influence the registry verdict. Probe: registry reports **497 blockers** while the band gate reports **ok:true** — the registry's "out-of-band" concept is disconnected from the authoritative band verdict.
- The report is unreachable by the agent: no tool or observation field surfaces it (see [01-orientation.md](01-orientation.md) dispatcher probe).
- `buildCalibrationReport`'s `publishable` is derived only from claim confidence/source metadata (`#calibrationClaimComplete:102-109` and `#claimBlockers:112-154`); it does not check `catalogGate`, band coverage, or evidence, so `publishable: true` can be reported for a release that the combined gate blocks.

## How to fix

1. Extend `CalibrationClaim` with `bandId` and bind it to a `src/farmbench/validity/calibration.ts#CalibrationBand`; have `claimBlockers` add a `band-rejected` blocker when `deviationReviewFor` does not accept the observed value, mirroring `calibrationAcceptanceGate:1316-1331`.
2. Thread the band verdict into `buildCalibrationReport` via an options argument (`{ acceptance: CalibrationAcceptanceGate }`) and include `agreement` in `CalibrationReport`.
3. Make the agent-visible `get_calibration_release` tool expose `report.status`, `report.publishable` and the blockers so the claim verdict is observable before an agent attempts a release.
