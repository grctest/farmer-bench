# 04 — Scope validation

**Loop stage:** does the lookup check the review's range and `sourceVersion` against the band?

## Source answer

Yes — `deviationReviewFor` (calibration.ts:1609) rejects a review unless all five scope predicates hold:

1. `bandId === result.id`
2. `sourceId === result.sourceId`
3. `sourceVersion === CALIBRATION_REVIEW_SOURCE_VERSION` (`'packet-v1'`, calibration.ts:1601)
4. `observedMin`/`observedMax` defined and `result.observed` within the **inclusive** range
5. `expiresOn` defined and `expiresOn >= asOf`

Missing metadata fails closed (there is no "no range = any range" default).

The V8 gate repeats the it via `gates.ts#waiverAccepted` (1151), which also requires the emitted `decision`/`expiresOn` to agree with the review.

## Runtime probe (probe script against the current tree)

| Case | `deviationReviewFor` | `calibrationAcceptanceGate.ok` |
|---|---|---|
| valid review (`soil-ph-optimum`, observed 5.8, asOf 2026-12-29) | found | `true` (status `documented`) |
| observed 5.5 (outside review range 5.7–5.9) | `null` | `false` — `soil-ph-optimum: unreviewed out-of-band deviation` |
| `sourceVersion: 'packet-v0'` | `null` | `false` |
| `observedMin`/`observedMax` omitted | `null` | `false` |
| `expiresOn: '2026-01-01'` with `asOf: '2026-12-29'` | `null` | `false` |

## Verdict for this stage

**Works.** Range and source-version scope are enforced in both the acceptance gate and the V8 gate; no failing case passed.

## Evidence

- `source-verified`: `calibration.ts#deviationReviewFor` (1609–1640), `gates.ts#waiverAccepted` (1151–1166).
- `runtime-probed`: `/tmp/probe-calibration-waiver-scope.ts` results listed above.
