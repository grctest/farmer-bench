# Stage 5 — Transport — welfare-premium farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=sell` with transport/transportCondition/hours | caller transport labels | manageLivestock | `transportWelfare` computed from persisted state; some outlets deliberately ignore caller values | mortality/shrink and price at settlement | ignored args disclosed | source-verified |
| auction, processor delivery, `cull_livestock`, `send_to_processing` | outlet args | markets/animal-care registries | state-derived condition/hours per outlet | receivable/cash once | welfare violation codes specific | source-verified |
| processor pickup | engine | livestock.ts:627-635 → `processorPickupOutcome` | uses average `healthPct` as welfare proxy | none | pickup risk not welfare-derived | source-verified |

## Complete trace

Caller transport values cannot improve settlement at any outlet; actual condition/hours, mortality/shrink and welfare violations are state-derived. The processor pickup proxy (WP-04) is a narrow misattribution, not a caller exploit.

## Findings raised in this stage

- **WP-04 (Low) — pickup uses health proxy.**
