# Stage 5 - Growth (feed-for-gain, weight, condition)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=growth_curve` is registered. |
| Reachable | pass | Read-only advisory over persisted weight/age. |
| Executed | pass | `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` and `SPECIES_GROWTH_CURVES`; `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` and `SPECIES_LIFECYCLE_BASELINES`. |
| Effective | pass | The herd tick (`advanceHerdForTick`, and `advanceHerdDetail` when selected) applies feed-to-gain, condition drift and mortality; weight feeds sale value through the livestock value path. |
| Observable / recoverable | pass | Growth curve readout matches persisted weight/condition. |
| Settled / durable | pass | Weight/condition persist across ticks.
| Repeatable / economical | pass (technical) | Multiple feeding cycles per season. |

## Trace

- Tool: `growth_curve`.
- Engine: `weightAtAgeKg`, `feedForGainKg`, `advanceHerdForTick`, `advanceHerdDetail`, `conditionDrift`, `dailyMortality`.
- Night caller: livestock tick.
- Persisted state: herd weight/condition/reserves.
- Observation/alert: herd status.
- Ledger/NAV: sale value from weight/condition.
- Exact symbols as above.

## Notes

No defect found; the helper-to-tick link is real (not advisory-only).
