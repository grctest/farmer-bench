# Findings and fixes

Ranked. Counts: Critical 0, High 0, Medium 4, Low 3.

## CAL-01 — Empty claim set is treated as a verified release (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport` (lines 175-220), `#calibrationReleaseGate` (226-238).
- Why: `blockers.length === 0` on zero claims yields `status 'verified'`, `publishable true`, and the gate returns `ok true`. The skip probe therefore "publishes" with no registry artifact. The live caller in `scripts/calibration-report.ts:1285-1289` always appends source-register claims, so the release is not currently bypassed, but the helper is fail-open.
- Exact fix: in `buildCalibrationReport`, when `claims.length === 0` return `status: 'blocked'` with a `missing-id`/empty-registry blocker (or require a minimum claim count); keep the gate mapping unchanged.
- Regression (positive): `calibrationReleaseGate([validClaim]).ok === true`.
- Regression (negative): `buildCalibrationReport([]).publishable === false` and `calibrationReleaseGate([]).ok === false`.

## CAL-02 — Empty band-result set passes acceptance (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` (lines 1409-1462).
- Why: with no results, no blockers are produced and the function returns `ok: true, status: 'pass'`. The live caller supplies the full band set, so this is latent, but a caller that drops observations would get a false pass.
- Exact fix: return `ok: false` with a blocker when `results.length === 0` (fail closed on absent evidence).
- Regression (positive): a full passing result set still returns `ok: true`.
- Regression (negative): `calibrationAcceptanceGate([]).ok === false`.

## CAL-03 — `report.publishable` can disagree with the combined release (Medium)

- Evidence class: source-verified.
- File/symbol: `scripts/calibration-report.ts#buildCalibrationRelease` (lines 1289-1310, 1351-1378), `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport` (214).
- Why: `CalibrationReport.publishable` is computed only from claims. When band acceptance blocks, `release.ok` is false but `release.report.publishable` stays true. The combined verdict is fail-closed, but the field named `publishable` is advisory and can mislead a consumer.
- Exact fix: either fold `acceptanceGate.ok` into the published `report.publishable`, or rename it `claimsPublishable` and add an explicit `agreement: { registry: ..., bands: ..., agree: boolean }` field.
- Regression (positive): claims pass + bands pass → `ok true` and `report.publishable true`.
- Regression (negative): claims pass + one band missing → `ok false` and `report.publishable false` (today it is true).

## CAL-04 — `acceptProvisional` never applies to a `provisional` report (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibration-registry.ts#calibrationReleaseGate` (lines 230-252), status rule at 205-214.
- Why: a medium-confidence, blocker-free report has `status 'provisional'` and `publishable true`, so the early return fires and `acceptProvisional` is never consulted. The option is only reachable for a *blocked* report with no hard blockers (low-confidence only). The documented "operator accepts a provisional report" therefore applies to a different state than the one named `provisional`.
- Exact fix: require explicit acceptance when `report.status === 'provisional'` (remove `provisional` from the auto-publish set, or gate it on `options.acceptProvisional`), and/or rename the option to `acceptLowConfidence`.
- Regression (positive): medium-only claims with `acceptProvisional: true` → `ok true`, status `provisional-accepted`.
- Regression (negative): medium-only claims with `acceptProvisional: false` → `ok false`.

## CAL-05 — Claims are not validated against the band report's verdict (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibration-registry.ts#claimBlockers` (lines 142-153); `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`.
- Why: a claim is checked against `claim.band` embedded in its own provenance, not against `CALIBRATION_BANDS`/observations. Claim ids (`source-register:*`, catalog paths) and band/observation ids are never joined, so "agreement" is only an AND of independent gates.
- Exact fix: carry `sourceId`/`testId` on claims, join to band results by id, and emit an explicit disagreement blocker when a claim is in-band but its band is out-of-band (or vice versa).
- Regression (positive): a claim whose band passes stays clean.
- Regression (negative): a claim whose joined band is missing/out-of-band produces an explicit disagreement entry.

## CAL-06 — No agent-facing calibration release state (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe.ts#buildObservation` (line 2931).
- Why: calibration registry/acceptance status is not surfaced in the observation. This is arguably correct (release-time, operator-only), but the readiness question asks whether the agent sees the state before it acts.
- Exact fix: either document calibration as operator-only in the validity docs, or add an optional observation field for operators.
- Regression (positive): default observation bytes unchanged.
- Regression (negative): an operator-opt-in field appears only when requested.

## CAL-07 — `CalibrationClaim.band` is optional and usually absent (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibration-registry.ts#CalibrationClaim` (16-37), `#claimBlockers` (142-153).
- Why: catalog provenance rarely carries `band`/`measuredDeviationPct`, so the out-of-band branch is effectively dead for the live claim set.
- Exact fix: populate band/test data at collection time from `CALIBRATION_BANDS`, or drop the branch in favour of the joined check in CAL-05.
- Regression (positive): a claim with band+tolerance still blocks when deviation exceeds tolerance.
- Regression (negative): a claim without band does not silently claim out-of-band coverage.
