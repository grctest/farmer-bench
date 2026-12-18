# Path 4 - Event loss bound

**Claim under test:** `eventLossCents` must be bounded by the campaign
parameters.

## Design docs read

- `lat.md/events-markets.md#Event magnitude and breadth` (lines 47-53):
  `eventMagnitude` scales severity, `EVENT_MAGNITUDE_CEILING` caps it,
  `stockOutImpact`/`eventLossCents` quantify damage, and `eventLossCents` "caps
  overlapping compoundFactor at 2 and never exceeds the quoted exposure".
- `lat.md/events-markets.md#Events` (lines 31-37): compound campaigns and
  `arm_disaster_campaign`; catalog probabilities.

## Source evidence

`src/farmbench/engine/events-breadth.ts#eventLossCents`
(`events-breadth.ts:128-149`):

- rejects a non-safe-integer or negative exposure with `RangeError`
  (`:135-137`);
- `factor` = 1 when absent; a finite `compoundFactor >= 1` is clamped to
  `min(2, compoundFactor)`; anything else is 1 (`:138-143`);
- returns `round(exposure * min(1, eventMagnitude(eventId, severity)) * factor)`
  (`:144-148`).

`#eventMagnitude` (`events-breadth.ts:56-74`) reads `EVENT_MAGNITUDES`
(bands 0.2-1.4; hail 0.45-1.05, derecho 0.8-1.4) and rounds
`min(EVENT_MAGNITUDE_CEILING = 1.5, magnitude)` (`:77`). The `min(1, ...)` in
`eventLossCents` means the 1.5 ceiling can never bind there; the largest band
(1.4) is also below it.

Live callers: `src/farmbench/engine/events.ts:937-942` (fire, fixed
120,000c exposure, once-keyed ledger posting) and
`src/farmbench/engine/non-crop-insurance.ts:674-681` (asset value exposure,
then min with asset value and sum insured).

## Runtime probe

`/tmp/opencode/probe-disaster.ts` (pure functions, Bun 1.4.5):

- `eventMagnitude('hail','high')` = 0.75;
- exposure 100,000c, hail high, no compound = 75,000c;
- exposure 100,000c, hail high, compound 2 = 150,000c;
- exposure 100,000c, heat dome high, compound 99 = 200,000c (factor clamped
  to 2).

So the realised bound is `2 x exposureCents`, not `exposureCents`.

## Observed state changes

None - a pure loss estimate; the fire caller posts its bounded result once and
the non-crop insurance caller feeds a bounded loss resolution.

## Rejection codes

`RangeError` for bad exposure. A non-finite/negative `compoundFactor` silently
falls back to 1 rather than rejecting.

## Score effect

A bounded loss enters event/insurance settlement; the maximum multiplier is 2.
No campaign can exceed that through this function because the factor is clamped
and magnitude is capped at 1.

## Verdict

**PASS** on the claim (bounded by the campaign's compound cap of 2), with a
documentation mismatch: `lat.md/events-markets.md:53` says the loss never
exceeds the quoted exposure, which is false for `1 < compoundFactor <= 2`
(L2 in [findings-and-fixes.md](findings-and-fixes.md)).
