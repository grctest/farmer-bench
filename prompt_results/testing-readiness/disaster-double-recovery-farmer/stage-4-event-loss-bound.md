# Stage 4 - Event loss bound

Recovery path: event magnitude and loss pricing.

Design intent: [[lat.md/events-markets.md#Event magnitude and breadth]] - the
catalog owns probabilities and durations; this layer transforms them into
observable, bounded effects, and `eventLossCents` "never exceeds the quoted
exposure".

## Source verification

- `eventMagnitude`
  ([[src/farmbench/engine/events-breadth.ts#eventMagnitude]]) reads the
  per-family `EVENT_MAGNITUDES` bands, falls back to 1/0.6/0.3 by severity, and
  is clamped to `EVENT_MAGNITUDE_CEILING` = 1.5.
- `eventLossCents`
  ([[src/farmbench/engine/events-breadth.ts#eventLossCents]],
  events-breadth.ts:128-149) returns
  `round(exposure x min(1, magnitude) x factor)` where `factor` is
  `min(2, compoundFactor)` (1 when absent or invalid). The magnitude term is
  capped at 1, so the result is bounded by `2 x exposure`.
- Callers: fire damage at events.ts:938-943 (exposure 120,000c, compound factor
  from overlapping hazards) and non-crop event loss at
  non-crop-insurance.ts:680-687 (no compound factor).

## Note (Low): the documented bound is exposure, the code permits 2x

With `compoundFactor` = 2 the function returns twice the quoted exposure, so
the statement "never exceeds the quoted exposure" in
[[lat.md/events-markets.md#Event magnitude and breadth]] is not true of the
implementation. The extra factor is deliberate compounding, but either the
doc or a final `min(exposure, ...)` is wrong.

## Verdict

Bounded by the campaign parameters (magnitude ceiling 1.5, effective 1;
compound factor 2). Effective, with a documentation mismatch. Runtime not
re-probed.
