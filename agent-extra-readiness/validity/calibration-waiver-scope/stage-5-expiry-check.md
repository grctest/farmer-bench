# Stage 5 — Expiry check

**Contract (`lat.md/validity.md:25`):** "deviation waivers are scoped and **expire**"; `CalibrationDeviationReview.expiresOn` is "ISO date after which the waiver no longer applies" (`calibration.ts:1365–1366`). All four shipped reviews expire `2027-12-31` (`calibration.ts:1379, 1392, 1405, 1420`).

**Live caller chain:** `deviationReviewFor` rejects when `review.expiresOn < asOf` (`calibration.ts:1461–1463`). `asOf` has a default of `CALIBRATION_REVIEW_AS_OF = '2026-11-14'` (`calibration.ts:1432`). `scripts/calibration-report.ts#buildCalibrationRelease` calls `calibrationAcceptanceGate(acceptanceResults)` at 1095 and `calibrationEvidence(acceptanceResults, CALIBRATION_DEVIATION_REVIEWS)` at 1096 — **neither passes `asOf`**.

**Probe results:**

- `evidence/waiver-probe.json`, `expired (asOf 2028-01-01) real reviews`: `reviewFound: null`, `gateOk: false`, all four bands blocked as unreviewed.
- `evidence/waiver-probe2.json`, `one review expired on its own date` (`expiresOn: '2020-01-01'`, default asOf): `reviewDecision: null`, `gateOk: false`, target blocked and in `rejectedIds`.

**What works:** the expiry comparison itself is live and fail-closed when an `asOf` is supplied, and a review whose own expiry predates the default `asOf` is rejected.

**What is broken:**

- The production release path never advances `asOf`. Because the constant `2026-11-14` is earlier than `2027-12-31`, the shipped waivers remain valid forever from the release path's point of view. After the real expiry date, `calibration:report` will still accept them and V8 will still pass.
- `CALIBRATION_REVIEW_AS_OF` is a hand-edited constant, not derived from the artifact being evaluated (`release-manifest.json#generatedAt`, the evidence artifact date, or the run clock). `lat.md/validity-evidence.md#Errata and retention` requires evidence to be pinned and recomputed; a frozen review date breaks that contract.
- No test asserts expiry behavior (`grep` for `deviationReviewFor|sourceVersion|CALIBRATION_DEVIATION_REVIEWS` across `tests/` returns no matches).

**Fix:** add an `asOf` argument to `buildCalibrationRelease`/`runCalibrationReport` (CLI flag `--as-of`) and pass it explicitly to `calibrationAcceptanceGate` (1095) and `calibrationEvidence` (1096); default it to the release artifact date rather than a source constant; add a fail-closed unit test for a review expired relative to `asOf`.
