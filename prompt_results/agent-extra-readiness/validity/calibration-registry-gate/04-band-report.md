# Stage 4 — Band report

Trace the band-acceptance path; does it produce an independent release verdict?

**Yes.** The band path is independent of the registry path and is the one the V8
publication gate actually consumes. It is also the path with the sharper fail-closed
logic.

## The band ledger

`src/farmbench/validity/calibration.ts#CALIBRATION_BANDS` (line 396) holds 68 bands
across 18 domains (`summarizeCalibrationBands`'s `byDomain` table). Observations come
from `scripts/calibration-report.ts#buildDefaultCalibrationObservations` (line 454),
which measures engine/catalog values with fixed synthetic seeds
(`calibration-weather-*`, `calibration-forecast-*`) and pure engine functions. A
static id diff finds 66 of 68 bands observed; the two without observations are
`market-analyst-accuracy` and `market-analyst-bias`.

The committed tests record the expected shape
(`tests/unit/validity/calibration.test.ts:68-137`):

- 8 metrics outside their bands,
- 6 `documented` deviations: `corn-gdd-to-maturity`, `soil-denitrification-onset`,
  `soil-ph-optimum`, `soybean-gdd-to-maturity`, `soybean-planting-loss-late`,
  `waterlogging-onset`,
- 5 accepted by scoped reviews (`CALIBRATION_DEVIATION_REVIEWS`, line 1515),
- `waterlogging-onset` rejected (no accept review),
- `CALIBRATION_ACCEPTANCE_BLOCKERS` (line 312) holds three bands open:
  `market-analyst-accuracy`, `market-analyst-bias`, `waterlogging-onset`.

## The gate

`#evaluateCalibrationBand` (line 1290) computes tolerance in **absolute units**:
`(max - min) * tolerancePct / 100` (line 1336), then a deviation percentage relative
to `band.min`/`band.max` (lines 1341-1343). Missing observations and unit mismatches
get their own dispositions.

`#calibrationAcceptanceGate` (line 1416):

1. Missing/incompatible results block immediately (early return at 1434).
2. Each `documented` deviation needs `deviationReviewFor(...).decision === 'accept'`,
   scoped to band, source, source version, observed range and unexpired date.
3. A band held open by `CALIBRATION_ACCEPTANCE_BLOCKERS` blocks even with an accept
   review (lines 1455-1460).

`#calibrationEvidence` (line 1661) projects each result to
`{ id, withinBand, waived, decision? }`, where `waived` is the governance overlay
(an accept review), separate from `withinBand` (physics truth).

## The V8 consumer

```
scripts/calibration-report.ts#runCalibrationReport
  → writes dist/calibration-evidence.json  { v8: { metrics, documented, accepted, rejected, acceptanceGate } }
scripts/validity-gates.ts#runCollection
  → --calibration-evidence dist/calibration-evidence.json
  → validity/evidence.ts#parseCalibrationEvidence
  → validity/gates.ts#evaluateValidityGates → V8
  → validity/gates.ts#evaluateCalibration
  → validity/publish-gate.ts#evaluatePublicationGate
```

`#evaluateCalibration` (gates.ts:1008) requires every `CALIBRATION_BANDS` id exactly
once, rejects unknown or duplicated ids, blocks every id named by
`CALIBRATION_ACCEPTANCE_BLOCKERS`, and fails any out-of-band metric that is not
`waived: true`. A missing V8 section is a missing gate and fails
(`evaluateValidityGates`, lines 554-558), so omitting the artifact fails closed.

## Findings

- **H-1 (High)** V8 trusts the artifact's `waived` bit. `parseCalibrationEvidence`
  (validity/evidence.ts:561-603) keeps only `id`, `withinBand` and an optional
  `waived: true` (line 591); `evaluateCalibration` never calls
  `deviationReviewFor`, so waiver scope, source version, observed range and expiry
  are not re-verified at gate time. The artifact also carries no `asOf`, schema
  version, generated-at timestamp or code/catalog hash. An artifact generated while
  a waiver was valid keeps passing V8 after `expiresOn` (all five reviews expire
  2027-12-31), while the recomputed `calibrationAcceptanceGate` would block.
- **M-1 (Medium)** The producer writes `acceptanceGate` but the consumer ignores it:
  `parseCalibrationEvidence` reads only `metrics` and optional `blockers`
  (lines 572-598). The `--evidence-out` artifact never includes `v8.blockers`, so
  `PublicationGateResult.calibrationBlockers` (publish-gate.ts:117, 140-143) has no
  producer in the release path and is always absent.
- **M-5 (Medium)** The band verdict is wall-clock dependent. `calibrationReviewAsOf`
  (calibration.ts:1405) returns `new Date().toISOString().slice(0, 10)`; it is the
  default `asOf` of `deviationReviewFor`, `calibrationAcceptanceGate` and
  `calibrationEvidence`, and `buildCalibrationRelease` calls them with no explicit
  date (scripts/calibration-report.ts:1306-1314). The same tree flips from pass to
  block after 2027-12-31, and two runs on different dates can disagree. Only tests
  pass the pinned `CALIBRATION_REVIEW_AS_OF`.
- **L-2 (Low)** The committed test expects V8's evidence text to contain
  `outside calibration bands: waterlogging-onset`
  (`tests/unit/scripts/calibration-report.test.ts:99-101`), but
  `evaluateCalibration` classifies registered blockers under
  `open acceptance blockers: …` and excludes them from `failed` (gates.ts:1023-1055).
  The failure-class vocabulary the test documents and the one the gate emits differ.

## What works

- V8 is fail-closed on a missing artifact, missing bands, duplicate bands, unknown
  bands and registered blockers.
- A documented deviation without an accept review fails both the acceptance gate and
  V8 (`documented !== pass`).
- Unit mismatches and non-finite observations become explicit failures rather than
  silent passes.
- The `acceptanceGate` in the artifact is a faithful snapshot of the band verdict at
  generation time.

## Probe substitute (live-caller chain)

```
scripts/validity-gates.ts#runCollection
  → parseCalibrationEvidence (validity/evidence.ts)
  → evaluateValidityGates (validity/gates.ts)
  → evaluateCalibration
  → evaluatePublicationGate (validity/publish-gate.ts)
```

with `deviationReviewFor` reachable only from the calibration-report side
(`buildCalibrationRelease`), not from the V8 side.
