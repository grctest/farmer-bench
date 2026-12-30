# 05 — Expiry check

**Loop stage:** does an expired review stop keeping a band green?

## Source answer

- `deviationReviewFor` (calibration.ts:1630): `if (review.expiresOn === undefined || review.expiresOn < asOf) return false;` — fail-closed on missing expiry, inclusive on the expiry date.
- Default `asOf` is the current UTC date: `calibrationReviewAsOf()` (calibration.ts:1410) returns `new Date().toISOString().slice(0, 10)`.
- The five shipped reviews expire `2027-12-31`. After that date the release gate rejects every documented deviation that relied on them.
- Live caller of the default: `scripts/calibration-report.ts:1369` calls `calibrationAcceptanceGate(acceptanceResults)` with no `asOf`.
- V8 re-check: `gates.ts#waiverAccepted` (1151) passes `metric.asOf` from the emitted artifact into `deviationReviewFor`.

## Runtime probe

With `asOf: '2026-12-29'` (today) and a review whose `expiresOn` is `2026-01-01`:

- `deviationReviewFor` → `null`
- `calibrationAcceptanceGate` → `ok: false`, blocker `soil-ph-optimum: unreviewed out-of-band deviation`
- V8 gate with `asOf: '2028-01-01'` on the `soil-ph-optimum` metric → `pass: false`, band appears in `outside calibration bands`

## Residual seam: artifact-supplied `asOf` is trusted

`gates.ts#waiverAccepted` (1151–1166) uses `metric.asOf` verbatim:

```ts
const review = deviationReviewFor({...}, CALIBRATION_DEVIATION_REVIEWS, metric.asOf);
```

`parseCalibrationEvidence` (`src/farmbench/validity/evidence.ts:628–700`) accepts any string that passes `Date.parse`. Nothing in `evaluateCalibration` consults the wall clock. Consequently:

- A freshly generated release artifact is judged against its emission date — correct for `scripts/release.ts`, where the report is regenerated immediately before `validity:gates`.
- A **stored/stale** artifact passed to `validity:gates --calibration-evidence <old.json>` keeps the old `asOf`, so a waiver that has since expired stays green until the artifact is regenerated. The gate cannot detect that the artifact is stale.

## Verdict for this stage

**Expiry works against the date it is given; the V8 gate has no freshness anchor of its own.** This is a medium-severity seam (`findings-and-fixes.md#F-02`).

## Evidence

- `source-verified`: `calibration.ts#calibrationReviewAsOf` (1410), `#deviationReviewFor` (1630), `gates.ts#waiverAccepted` (1151), `evidence.ts#parseCalibrationEvidence` (628–700).
- `runtime-probed`: expired review rejected by both the lookup and the acceptance gate; expired waiver in V8 rejected.
