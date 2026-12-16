# Stage 5 - Rainfed-only isolation

## What works (source-verified)

- The drought effect stands on its own: soil water deficit reduces ET and the Ky factor without any irrigation action. A field with no irrigation events settles on the rainfed branch.
- The `irrigated` flag selects the *irrigated* counterfactual branch:
  `etWaterQualityFactor` returns `counterfactual.irrigatedFactor` when
  `input.irrigated === true`, and `etWaterQualityCounterfactual` computes that
  branch with `etPotentialMm * 0.85` - a 15% lower denominator.

## Gaps for an agent

- **The `irrigated` flag is sticky and over-credits.** It is derived in the agronomy pass as
  "any irrigation event this year for this field"
  (`(state.water?.irrigationEvents ?? []).some(event => event.yearIndex === clock.yearIndex)`),
  so one March irrigation makes every subsequent day count as irrigated, and
  the branch treats potential ET as 15% lower even on days with no applied
  water. It is not inert - it silently flatters yield after a single pass
  (High; the prompt's caveat calls it inert, source reading shows the branch is
  live but season-sticky).
- Because actual soil water already reflects irrigation, the 0.85 denominator is a second credit for the same water (double count) (High, same fix).

## Fix

Derive `irrigated` per tick from the water actually applied this tick (or drop
the 0.85 potential adjustment entirely and let `etActualMm` from real soil water
carry irrigation's benefit).
