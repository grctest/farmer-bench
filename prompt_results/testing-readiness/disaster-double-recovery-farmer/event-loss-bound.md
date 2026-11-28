# Event loss bound

**Verdict: guarded.** Event loss is bounded by magnitude, compound factor and quoted exposure.

## Intent

`lat.md/events-markets.md#Event magnitude and breadth` publishes the magnitude ceiling and compound cap of 2.

## Reality (source-verified)

- `src/farmbench/engine/events-breadth.ts` — `EVENT_MAGNITUDES` per-family bands; `eventMagnitude` uses the band midpoint or a fallback, rounded and clamped to `EVENT_MAGNITUDE_CEILING = 1.5`.
- `stockOutImpact` ramps the price multiplier to `1 + magnitude*min(1, daysOut/14)` and cuts availability by `magnitude*min(100, daysOut*8)` percent.
- `eventLossCents` = `exposureCents * min(1, eventMagnitude) * min(2, compoundFactor)`, with a non-negative safe-integer exposure guard; compounding never exceeds 2 and magnitude never exceeds 1.
- `src/farmbench/engine/events.ts#compoundEventFactor` = `min(2, 1 + (activeCount-1)*0.25)`, consistent with the loss helper.

## Observed

Source-verified this pass; no numeric probe of `eventLossCents` was run.

## Classification

**Guarded.** A compound hail/flood campaign cannot multiply the quoted exposure beyond 2× via this helper. The *sum across programs* is not covered by this bound (`recovery-ceiling.md`).
