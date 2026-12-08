# Findings and fixes

Ranked. Counts: Critical 0, High 0, Medium 4, Low 3.

## CAL-01 — Empty claim set is treated as a verified release (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport` (lines 175-220), `#calibrationReleaseGate` (226-238).
- Why: `blockers.length === 0` on zero claims yields `status 'verified'`, `publishable true`, and the gate returns `ok true`. The skip probe therefore "publishes" with no registry artifact. The live caller in `scripts/calibration-report.ts:1285-1289` always appends source-register claims, so the release is not currently bypassed, but the helper is fail-open.
- Exact fix: in `buildCalibrationReport`, when `claims.length === 0` return `status: 'blocked'` with a `missing-id`/empty-registry blocker (or require a minimum claim count); keep the gate mapping unchanged.
- Regression (positive): `calibrationReleaseGate([validClaim]).ok === true`.
- Regression (negative): `buildCalibrationReport([]).publishable === false` and `calibrationReleaseGate([]).ok === false`.
- Re-verified: empty claims still produce `status 'verified'`, `publishable true` (`calibration-registry.ts:205-214`) and the gate early-returns `ok true` (`:230-238`) (source-verified). Fix is valid as written; the live caller always supplies claims (`scripts/calibration-report.ts:1285-1289`), so it changes no current release verdict. Note `CalibrationBlockerReason` has no empty-registry variant - add one or use `missing-id` with an explicit detail.

## CAL-02 — Empty band-result set passes acceptance (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` (lines 1409-1462).
- Why: with no results, no blockers are produced and the function returns `ok: true, status: 'pass'`. The live caller supplies the full band set, so this is latent, but a caller that drops observations would get a false pass.
- Exact fix: return `ok: false` with a blocker when `results.length === 0` (fail closed on absent evidence).
- Regression (positive): a full passing result set still returns `ok: true`.
- Regression (negative): `calibrationAcceptanceGate([]).ok === false`.
- Re-verified: with no results both blocker loops are empty and the function returns `ok: true`, `status: 'pass'` (`calibration.ts:1414-1421, 1451-1461`) (source-verified). Fix is valid; the live caller supplies one result per band (`calibration.ts:1357-1363`, `scripts/calibration-report.ts:1306-1310`).

## CAL-03 (Medium, corrected scope) — `report.publishable` can disagree with the combined release

- Evidence class: source-verified.
- File/symbol: `scripts/calibration-report.ts#buildCalibrationRelease` (lines 1289-1310, 1351-1378), `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport` (214).
- Why: `CalibrationReport.publishable` is computed only from claims. When band acceptance blocks, `release.ok` is false but `release.report.publishable` stays true. The combined verdict is fail-closed, but the field named `publishable` is advisory and can mislead a consumer.
- Corrected: the disagreement runs both ways. With `--accept-provisional`, `catalogGate.ok` can be true while `report.publishable` is false (the report stays `blocked`), so the field cannot be used as a proxy for the combined verdict in either direction (`calibration-registry.ts:205-214, 226-252`; `scripts/calibration-report.ts:1289-1292, 1362-1367`) (source-verified).
- Exact fix: either fold `acceptanceGate.ok` into the published `report.publishable`, or rename it `claimsPublishable` and add an explicit `agreement: { registry: ..., bands: ..., agree: boolean }` field.
- Improved fix: prefer the rename plus `agreement: { registryOk, bandsOk, releaseOk, agree }` computed once in `buildCalibrationRelease`; do not only fold acceptance into `publishable`, because `--accept-provisional` legitimately makes `release.ok` true while the claim report is blocked (`calibration-registry.ts:239-252`).
- Regression (positive): claims pass + bands pass → `ok true` and `report.publishable true`.
- Regression (negative): claims pass + one band missing → `ok false` and `report.publishable false` (today it is true).
- Regression (negative, reverse direction): low-confidence-only claims + `acceptProvisional: true` → `release.ok true`, `claimsPublishable false`, `agreement.agree` records the operator override.

## CAL-04 — `acceptProvisional` never applies to a `provisional` report (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibration-registry.ts#calibrationReleaseGate` (lines 230-252), status rule at 205-214.
- Why: a medium-confidence, blocker-free report has `status 'provisional'` and `publishable true`, so the early return fires and `acceptProvisional` is never consulted. The option is only reachable for a *blocked* report with no hard blockers (low-confidence only). The documented "operator accepts a provisional report" therefore applies to a different state than the one named `provisional`.
- Exact fix: require explicit acceptance when `report.status === 'provisional'` (remove `provisional` from the auto-publish set, or gate it on `options.acceptProvisional`), and/or rename the option to `acceptLowConfidence`.
- Regression (positive): medium-only claims with `acceptProvisional: true` → `ok true`, status `provisional-accepted`.
- Regression (negative): medium-only claims with `acceptProvisional: false` → `ok false`.
- Re-verified: `status 'provisional'` implies `publishable true` (`calibration-registry.ts:205-214`), so the early return (`:231-238`) fires before `acceptProvisional` is read; the option is reachable only for a `blocked` report whose blockers are all `low-confidence` (`:239-252`) (source-verified). Fix is valid; changing the publishable set also interacts with CAL-03's `publishable` semantics, so land both together.

## CAL-05 — Claims are not validated against the band report's verdict (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibration-registry.ts#claimBlockers` (lines 142-153); `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`.
- Why: a claim is checked against `claim.band` embedded in its own provenance, not against `CALIBRATION_BANDS`/observations. Claim ids (`source-register:*`, catalog paths) and band/observation ids are never joined, so "agreement" is only an AND of independent gates.
- Exact fix: carry `sourceId`/`testId` on claims, join to band results by id, and emit an explicit disagreement blocker when a claim is in-band but its band is out-of-band (or vice versa).
- Regression (positive): a claim whose band passes stays clean.
- Regression (negative): a claim whose joined band is missing/out-of-band produces an explicit disagreement entry.
- Re-verified: the only band check is against the claim's own `band`/`measuredDeviationPct` (`calibration-registry.ts:142-153`); `CALIBRATION_BANDS` lives at `calibration.ts:397-1231` (source-verified). `CalibrationClaim.testId` already exists (`calibration-registry.ts:30`) and source-register claims populate it (`scripts/calibration-report.ts:411`), so the join needs no schema addition.

## CAL-06 — No agent-facing calibration release state (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe.ts#buildObservation` (line 2931).
- Why: calibration registry/acceptance status is not surfaced in the observation. This is arguably correct (release-time, operator-only), but the readiness question asks whether the agent sees the state before it acts.
- Exact fix: either document calibration as operator-only in the validity docs, or add an optional observation field for operators.
- Regression (positive): default observation bytes unchanged.
- Regression (negative): an operator-opt-in field appears only when requested.
- Re-verified: `buildObservation` (`observe.ts:2931`) carries no calibration release/acceptance field; the only `calibration` hits in the observation are unrelated machinery values (`observe.ts:2963` `calibrationDebitPct`) and the forecast-calibration enabling tool (`observe.ts:613`) (source-verified).

## CAL-07 — `CalibrationClaim.band` is optional and usually absent (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibration-registry.ts#CalibrationClaim` (16-37), `#claimBlockers` (142-153).
- Why: catalog provenance rarely carries `band`/`measuredDeviationPct`, so the out-of-band branch is effectively dead for the live claim set.
- Exact fix: populate band/test data at collection time from `CALIBRATION_BANDS`, or drop the branch in favour of the joined check in CAL-05.
- Regression (positive): a claim with band+tolerance still blocks when deviation exceeds tolerance.
- Regression (negative): a claim without band does not silently claim out-of-band coverage.
- Re-verified: `band` and `measuredDeviationPct` remain optional (`calibration-registry.ts:32-34`) and the out-of-band branch is guarded on both (`:142-146`) (source-verified). `collectCalibrationClaims` only sets `band` when the provenance block has one (`scripts/calibration-report.ts:366, 376-379`).

## NEW-01 - Medium - A missing source is laundered into `'unknown'` and never blocks

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `scripts/calibration-report.ts#collectCalibrationClaims` (`:333`), `src/farmbench/engine/calibration-registry.ts#claimBlockers` (`:122-134`)
- Why: `collectCalibrationClaims` substitutes `'unknown'` when a catalog provenance block has no `source`, so the `missing-source` blocker (`claim.source.length === 0`) can never fire for catalog-derived claims. A provenance block with no source is therefore publishable as source `'unknown'` (it is not `'estimate'` either), and `metadataGaps` does not track source at all. The live source-register claims always carry a source, so this is a catalog-provenance loophole rather than a current release bypass.
- Exact fix: keep `source` optional/empty at collection time (do not default it) so `claimBlockers` sees the true absence, or add an explicit `unknown-source` blocker reason when the provenance block lacks a source. Add `missingSource` to `metadataGaps`.
- Positive regression: a catalog claim with `source: 'USDA NASS 2025'` still passes.
- Negative regression: a provenance block without `source` yields a blocker (or `source: ''`) instead of `'unknown'`, and `buildCalibrationReport` marks it blocked.

## Enhancement pass summary

| Finding | Original | Disposition | Enhanced |
| --- | --- | --- | --- |
| CAL-01 | Medium | Confirmed | Medium |
| CAL-02 | Medium | Confirmed | Medium |
| CAL-03 | Medium | Corrected (incomplete scope) | Medium |
| CAL-04 | Medium | Confirmed | Medium |
| CAL-05 | Low | Confirmed | Low |
| CAL-06 | Low | Confirmed | Low |
| CAL-07 | Low | Confirmed | Low |
| NEW-01 | - | New | Medium |

Counts: confirmed 6, corrected 1, invalidated 0, new 1, superseded 0. All eight findings are `source-verified`; no runtime was re-probed. The report verdict stays **Partially functional** because the combined release is fail-closed but the helper-level and `publishable`-field defects remain.
