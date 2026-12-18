# Stage 3 — Deviation lookup (re-audit)

Question: how is a deviation review found for an out-of-range band?

**Runtime not re-probed (operator constraint).** The lookup below is traced
statically from its current predicates.

## What the docs promise

`lat.md/validity.md` (line 25): "Fail-closed deviation waivers are scoped and
expire through `CALIBRATION_DEVIATION_REVIEWS` and `deviationReviewFor`."
The `#CalibrationDeviationReview` doc comment (calibration.ts:1487–1512) says
`accept` records an explicit sign-off, `reject` keeps the deviation visible and
fail-closed, and every accepted deviation remains listed in the report.

## The lookup (re-verified at calibration.ts:1604–1631)

`src/farmbench/validity/calibration.ts#deviationReviewFor` takes a
`Pick<CalibrationBandResult, 'id' | 'observed' | 'sourceId'>`, a review list
(default `#CALIBRATION_DEVIATION_REVIEWS`) and an `asOf` string (default
`#calibrationReviewAsOf()`), and returns the first review that passes every
predicate, else `null`:

1. `review.bandId === result.id` (line 1611)
2. `review.sourceId === result.sourceId` (line 1612)
3. `review.sourceVersion === CALIBRATION_REVIEW_SOURCE_VERSION` (`'packet-v1'`,
   line 1613–1615)
4. `observedMin`/`observedMax` are defined and `result.observed` is non-null and
   inside the inclusive range (lines 1616–1624)
5. `expiresOn` is defined and not before `asOf` (lines 1625–1627)

The registry is a frozen in-source array: `#CALIBRATION_DEVIATION_REVIEWS`
(calibration.ts:1515–1586): corn GDD, soybean GDD, denitrification onset,
soybean late planting loss, soil pH. All five expire `2027-12-31`, all stamped
`sourceVersion: 'packet-v1'`.

## Consumers (live-caller chain, re-verified)

- `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate`
  (calibration.ts:1448–1453) — a `documented` band is accepted only when
  `deviationReviewFor(...).decision === 'accept'`.
- `src/farmbench/validity/calibration.ts#calibrationEvidence`
  (calibration.ts:1678–1715) — sets `waived` from the same lookup and splits
  `accepted` / `rejected`.
- `src/farmbench/validity/catalog-provenance.ts` builds `DECISION_BY_ID` from the
  registry keyed by `sourceId` (catalog-provenance.ts:96–98) so a constant can be
  labelled `decision` with its expiry; `catalogProvenanceTag` is exported through
  `src/farmbench/public/ops-validity.ts` (line 40). This is descriptive, not
  enforcement.

Both enforcing consumers are called only from
`scripts/calibration-report.ts#buildCalibrationRelease` (lines 1310 and 1311).
A fresh grep over `src/farmbench/engine`, `/tools`, `/runner` and `/season`
found no consumer of `deviationReviewFor`. No engine, tool, or season path calls
it.

## What works

- The lookup is pure and total: every scope dimension is checked, and missing
  metadata fails closed (no waiver).
- `reject` reviews are returned by the lookup but rejected by both callers, so a
  recorded rejection blocks rather than waives.
- The producer's acceptance gate and evidence agree because they share the
  lookup.

## What is broken or missing for an AI agent

- The lookup is not reachable from the agent loop; an AI agent cannot inspect
  or contest a waiver (F3).
- `sourceVersion` is compared to a module constant rather than to the band's
  source record (F5).
- Three reviews cannot match the current observations, and nothing flags that
  (F6).
- No registry validation exists, so a malformed review is silently dead (F7).

## How to fix

Add `#assertCalibrationReviewRegistry(reviews, bands)` (known band, matching
source, ISO expiry) and a stale-review reconciliation, and expose the resulting
review state through the read-only calibration tool proposed in stage 1. See
**F3, F5, F6, F7** in `findings-and-fixes.md`.

## Stage verdict

| Check | Result |
| --- | --- |
| Exposed | No |
| Reachable | Yes — `calibration-report` → `calibrationAcceptanceGate` / `calibrationEvidence` → `deviationReviewFor` |
| Functional | Yes as a pure scope filter; no live agent-facing effect |
