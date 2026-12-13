# Stage 2 - Conservative sizing

Does the estimator over-count before serialization, so an under-cap estimate
guarantees an under-cap payload?

## Contract

`lat.md/runner-internals.md#Turn transcripts` / `#Observation and result
caching`: `estimateJsonBytes` conservatively over-counts and returns
`limit + 1` for cycles or BigInt, so an under-cap estimate guarantees an
under-cap serialized payload.

## What the source shows (verified)

`estimateJsonBytes` (`src/farmbench/runner/dispatcher-transcript.ts:127-181`):

- strings: exact `Buffer.byteLength(JSON.stringify(value))`;
- numbers: 24 bytes (over-count), booleans 5, null 4, `undefined`/functions 4;
- arrays: brackets + commas + items;
- objects: braces + commas + serialized keys + colons;
- BigInt: `limit + 1`; repeated object identity: `limit + 1` (conservative for
  cycles, though also for shared references).

For plain JSON values the estimate is an upper bound, and `boundToolResultData`
re-checks the real serialized byte length before truncating
(`:267-268`), so an over-estimate cannot cause a false truncation.

## Defect

- **TR-04 (Low)** - the object branch walks enumerable own properties, so an
  object with `toJSON` is under-counted. `new Date()` has no enumerable own
  properties (estimated 2 bytes) but serializes to a quoted date string
  (`{"d":"2026-..."}`). The "estimate under cap => payload under cap" guarantee
  therefore does not hold for such objects.

## Verdict

**Conservative for plain JSON; not for `toJSON` objects.**
