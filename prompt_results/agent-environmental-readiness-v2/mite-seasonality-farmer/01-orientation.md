# Stage 1 - Orientation: mite load, season, treatment windows

Verdict: **WORKS** with a missing forecast.

## Evidence

- `get_apiary_quality` (`foundation.ts` 757-870) returns `miteLevel`,
  `varroaSeasonFactor` (with the day's tMax), `miteDynamics`
  (`accumulatedMiteGrowth`, `predictedThresholdDay`, `treatmentWindowOpen`,
  `withdrawalUntilTick`), `winterRisk` and the apiary grade.
- The observation apiary block repeats `varroaSeasonFactor` and
  `miteDynamics` (`observe-views.ts` 3789-3834).
- `apiaryAlerts` (`bees.ts` 893-907) warns above the watch level with the brood
  season percentage, the damage gate and `manage_bees action=treat` as the
  enabling tool.
- The mite constants live in `bees-mite-constants.ts`
  (`MITE_HEALTH_DEBIT_THRESHOLD = 0.5`).

## What is broken for an agent

1. `miteDynamics.predictedThresholdDay` is hardcoded `null` in both reads
   (`foundation.ts` 860-862; `observe-views.ts` 3830-3832). The field exists
  but never forecasts when the colony reaches the 50% damage gate, which is the
   central seasonal-timing decision. See F39-03.
2. `get_bee_treatment_guard` (named in the prompt) is not a current symbol;
   the guard is only visible as `manage_bees treat` refusals
   (`registry-livestock-bees-actions.ts` 586-609) and the `miteDynamics`
   fields. Symbol drift.
3. The alert's season percentage omits temperature
   (`varroaSeasonFactor(state.clock.day)`), while the growth path includes it
   (`bees.ts` 893 vs 1319-1323).

## Fix

- Fill `predictedThresholdDay` from the current growth rate and mite level, and
  share one season-factor call (with temperature) between the alert and the
  tick (F39-03, F39-02).
