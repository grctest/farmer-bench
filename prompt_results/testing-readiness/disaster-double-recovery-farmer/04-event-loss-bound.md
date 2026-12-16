# Path 4 - Event loss bound

Claim under test: `eventLossCents` must be bounded by the campaign parameters
(`lat.md/events-markets.md#Event magnitude and breadth`).

## Source evidence (source-verified)

`eventLossCents({eventId, severity, exposureCents, compoundFactor?})`
(`src/farmbench/engine/events-breadth.ts:128`):

- rejects negative or non-integer exposure (`RangeError`);
- `factor` = 1 when absent, else `min(2, compoundFactor)` for a finite
  `>= 1` value, else 1;
- returns `round(exposure * min(1, eventMagnitude(eventId, severity)) *
  factor)`.

`eventMagnitude` reads the published per-family bands (`EVENT_MAGNITUDES`) and
clamps to `EVENT_MAGNITUDE_CEILING` = 1.5. Live callers are
`src/farmbench/engine/events.ts:937` and
`src/farmbench/engine/non-crop-insurance.ts:674`.

## Observed state changes

None - a pure loss estimate consumed by event and insurance paths.

## Rejection codes

`RangeError` for bad exposure.

## Score effect

Bounded loss enters insurance/event settlement; the maximum multiplier is 2.

## Verdict

PASS-WITH-DOC-NOTE (source-verified). Loss never exceeds `2x` exposure, but
`lat.md/events-markets.md#Event magnitude and breadth` says it "never exceeds the
quoted exposure" - false when `compoundFactor` is between 1 and 2 (finding F2).
Also, `min(1, magnitude)` makes the 1.5 ceiling unreachable here.
