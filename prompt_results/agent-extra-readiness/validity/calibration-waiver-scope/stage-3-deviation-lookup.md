# Stage 3 — Deviation lookup

**Verdict: FAIL.** The lookup finds a review by band id and range/expiry, but never validates the review's source metadata.

**Doc intent.** Prompt: "trace how a deviation review is found for an out-of-range band"; doc says waivers are "scoped" (`lat.md/validity.md#Calibration and performance`).

**Source-verified.** `deviationReviewFor(result, reviews = CALIBRATION_DEVIATION_REVIEWS, asOf = CALIBRATION_REVIEW_AS_OF)` (`src/farmbench/validity/calibration.ts:1494-1520`) uses `reviews.find(...)` and checks:
- `review.bandId !== result.id` → skip (`:1501`);
- `observedMin` / `observedMax` against `result.observed` (`:1502-1513`);
- `expiresOn < asOf` → skip (`:1514-1516`).
It returns the first matching review (`:1518`) regardless of `review.decision` — callers check `decision` themselves. Crucially, `review.sourceId` and `review.sourceVersion` are never read.

**Runtime-probed.** `baseline.accepts {"review":"accept","gate":"documented"}`; `probe.wrongSourceVersion {"review":"accept","gate":"documented"}`; `probe.wrongSourceId {"review":"accept","gate":"documented"}`.

**Agent impact.** A band whose measurement came from a different source edition can be "covered" by an unrelated sign-off.

**Fix.** Add source scope checks inside `deviationReviewFor` (F-04-01).
