# 03 — Deviation lookup

**Loop stage:** trace how a deviation review is found for an out-of-range band.

## The lookup (source-verified)

`src/farmbench/validity/calibration.ts#deviationReviewFor` (1609):

```ts
reviews.find((review) => {
  if (review.bandId !== result.id) return false;
  if (review.sourceId !== result.sourceId) return false;
  if (review.sourceVersion !== CALIBRATION_REVIEW_SOURCE_VERSION) return false;
  if (review.observedMin === undefined || review.observedMax === undefined ||
      result.observed === null || result.observed < review.observedMin ||
      result.observed > review.observedMax) return false;
  if (review.expiresOn === undefined || review.expiresOn < asOf) return false;
  return true;
}) ?? null
```

## Live caller chain

1. `scripts/calibration-report.ts#buildCalibrationRelease` (1365–1375) → `evaluateCalibrationBands` → `calibrationAcceptanceGate(acceptanceResults)` (default reviews = `CALIBRATION_DEVIATION_REVIEWS`, default `asOf` = `calibrationReviewAsOf()`).
2. `calibration.ts#calibrationAcceptanceGate` (1454) — for each `documented` result requires `deviationReviewFor(...)?.decision === 'accept'`.
3. `calibration.ts#calibrationEvidence` (1694) — emits `waived`, `decision`, `expiresOn`, `sourceId`, `asOf` into the V8 artifact.
4. `src/farmbench/validity/gates.ts#waiverAccepted` (1151) — **re-checks** the waiver from the emitted metric using `deviationReviewFor(..., CALIBRATION_DEVIATION_REVIEWS, metric.asOf)`.
5. `scripts/calibration-report.ts:1393` — claim-to-band reconciliation also calls `deviationReviewFor`.

## Where reviews come from

`src/farmbench/validity/calibration.ts#CALIBRATION_DEVIATION_REVIEWS` (1520) is a hard-coded constant of five reviews:

| bandId | sourceId matches band | range | expiresOn | sourceVersion |
|---|---|---|---|---|
| `corn-gdd-to-maturity` | yes | 1400–1450 | 2027-12-31 | packet-v1 |
| `soybean-gdd-to-maturity` | yes | 1190–1210 | 2027-12-31 | packet-v1 |
| `soil-denitrification-onset` | yes | 0.59–0.61 | 2027-12-31 | packet-v1 |
| `soybean-planting-loss-late` | yes | 0.0068–0.0072 | 2027-12-31 | packet-v1 |
| `soil-ph-optimum` | yes | 5.7–5.9 | 2027-12-31 | packet-v1 |

All five bind to real bands and matching `sourceId`s (probe `/tmp/check-review-bindings.ts`). There is **no artifact, JSON or tool input** for reviews — the JSON report serialises them read-only (`deviationReviews`).

## Verdict for this stage

**Lookup is complete and correctly scoped; it is not reachable by the agent or by an operator without editing TypeScript.** Every lookup path is real and live in release.

## Evidence

- `source-verified`: `calibration.ts#deviationReviewFor` and five live callers; `calibration.ts#CALIBRATION_DEVIATION_REVIEWS`.
- `runtime-probed`: valid `soil-ph-optimum` review found (`decision: accept`); binding probe shows all five reviews match their band `sourceId`.
- `doc-verified`: `lat.md/validity.md#Calibration and performance` line 25.

## Fix

Optionally load reviews from a hash-pinned operator JSON file (same pattern as operator evidence) so renewal needs a data change, not a source edit. See `findings-and-fixes.md#F-06`.
