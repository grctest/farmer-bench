# Stage 1 — Orientation

**Verdict: PASS.** Bands, their ranges, and the deviation-review rules are documented and present in code.

**Doc intent.** `lat.md/validity.md#Calibration and performance`: per-domain bands from `CALIBRATION_BANDS`, accept decisions from `calibrationAcceptanceGate`, and "fail-closed deviation waivers are scoped and expire through `CALIBRATION_DEVIATION_REVIEWS` and `deviationReviewFor`".

**Source-verified.** `CalibrationBand` (`src/farmbench/validity/calibration.ts:243-256`) has `id`, `sourceId`, `domain`, `unit`, `min`, `max`, `tolerancePct`, `testId`, `confidence`, `basis`. `CALIBRATION_BANDS` (`:309-…`) includes late bands via `LATE_CALIBRATION_BANDS` (`:732`). `CalibrationDeviationReview` (`:1391-1407`) declares `bandId`, `sourceId`, `sourceVersion`, `observedMin`, `observedMax`, `expiresOn`, `decision`, rationale/owner/issue. `buildObservation` (`engine/observe.ts:2280+`) does not project bands or reviews to the agent — they are release/operator evidence.

**Runtime-probed.** `review.scope` confirmed the real first review binds band `corn-gdd-to-maturity`, source `corn-gdd-to-maturity-c-days`, version `packet-v1`, range 1400–1450, expiry 2027-12-31, with baseline as-of 2026-11-14.

**Agent impact.** The information exists in code/docs but is not agent-visible through tools; this audit evaluates the release seam, not the agent's view.

**Fix.** Scope validation defect is in stage 4.
