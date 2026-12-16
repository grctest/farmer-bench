# Stage 3 - Deviation lookup

## How a review is found for an out-of-range band

**source-verified.** `calibrationAcceptanceGate` (calibration.ts:1416-1485)
collects `documented` results and asks, for each:

```ts
deviationReviewFor(result, reviews, asOf)?.decision !== 'accept'
  ? blocker : accepted
```

`deviationReviewFor` (calibration.ts:1604-1631) is the single lookup:

1. `review.bandId !== result.id` → skip.
2. `review.sourceId !== result.sourceId` → skip.
3. `review.sourceVersion !== CALIBRATION_REVIEW_SOURCE_VERSION` → skip.
4. missing `observedMin`/`observedMax`, null observed, or observed outside
   `[observedMin, observedMax]` → skip.
5. missing `expiresOn` or `expiresOn < asOf` → skip.
6. otherwise return the first matching review.

It returns reject reviews too; the caller checks `decision`.

## Lookup notes

- First match wins; two reviews covering one band are not rejected. A later
  `accept` after an earlier `reject` can never be reached.
- The source version is a single global constant, so a review is silently
  unusable if the packet version advances - fail closed, but with no diagnostic
  naming the version mismatch.
