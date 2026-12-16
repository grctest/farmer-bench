# Stage 6 - Planning response

## What works (source-verified)

- Regime shifts reach decisions: planting windows and soil temperature, drought
  ET, water stress Ky, runoff suppression under drought, wet-day probability,
  and the growing-season GDD shift (`quarterlyCropGdd` applies
  `growing_season_shift_days` as a bounded +-1% GDD per shifted day).
- Crop choice and planting date are real agent decisions through `plant_field`
  with catalog windows and gates.

## Gaps for an agent

- The agent's crop/planting decision tools do not show the regime-adjusted expectation (e.g., expected water deficit or frost risk for a candidate crop this year), so responding to the regime requires the agent to infer it from the label (Medium).
- Whiplash suppression changes the current year's regime after the fact (stage 3), so a plan made on the raw catalog probability can be invalidated silently.

## Verdict

**Functional**: the regime changes real outcomes; the response is under-supported.
