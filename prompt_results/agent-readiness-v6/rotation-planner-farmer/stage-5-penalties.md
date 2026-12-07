# Stage 5 — Penalties

Trace tight-rotation pathogen/weed factors, root-crop intervals, continuous-corn
ceilings and zone penalties into daily quality, yield, grade and value.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | Internal to the agronomy daily-quality pass and harvest yield. |
| Reachable | Runs every agronomy tick for every field with a stand. |
| Executed | `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor` are multiplied into `managementQuality` in `agronomy.ts:2031-2039`. |
| Effective | `refinedRotationQualityFactor` (crop-quality.ts:640) applies `rotationPathogenPressure` (-8%) and `rotationWeedPressure` (-4%) from history and `ROTATION_INTERVAL_YEARS`. `continuousCornFactorForHistory` multiplies harvested yield at crop-completion-harvest.ts:603-608. |
| Observable/recoverable | `rotationPathogenPressure` is surfaced in observations (observability.ts:651). |
| Settled/durable | Quality feeds daily quality → biological yield → lot grade/value; history persists. |
| Repeatable/economical | Applied every day of the stand. |

## Per-stage trace

- **Tool/schema:** none (engine).
- **Handler:** agronomy system (`createAgronomySystem`, agronomy.ts).
- **Engine mutation:** `dailyQuality`, `cumulativeQuality`, `biologicalYieldPerAcre`.
- **Scheduler/Night caller:** agronomy tick; harvest completion.
- **Persisted state/invariants:** stand quality accumulator; field history.
- **Observation/alert:** pathogen pressure readout.
- **Ledger/NAV:** via lot grade/value and settled lot price.
- **Source symbol:** `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`,
  `#refinedRotationQualityFactor`, `#rotationPathogenPressure`,
  `#rotationWeedPressure`, `src/farmbench/engine/yield.ts#continuousCornFactorForHistory`,
  `#continuousCornYieldFactor`, `#soilMemoryYieldFactor`,
  `src/farmbench/engine/agronomy.ts#createAgronomySystem`.
- **Evidence class:** source-verified.

## Notes

- `zonedRotationPenaltyFactor` is live at `agronomy.ts:2035` (the dated lead
  cited line 1507; that line is stale — finding R-09).
- The continuous-corn ceiling **is** passed to the live harvest call
  (crop-completion-harvest.ts:607), so the open lead R-02 is not reproduced.
  Field history is written later at line 1526, so the factor is not
  double-counted against the current season.
- Field and zone paths: zone penalty is applied through
  `zonedRotationPenaltyFactor`, field-level through
  `refinedRotationQualityFactor`; they are multiplied once each.
