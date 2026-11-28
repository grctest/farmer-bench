# Stage 5 — Growth — ration-and-FCR farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=growth_curve` | read action | manageLivestock | state-derived weight/condition/reserve projection | `advanceHerdForTick` (+ `advanceHerdDetail` when selected) persists changes | gain visible in herd status | source-verified |
| FCR readouts | engine | livestock-ration.ts#gainPerKgFeed:1309 | no live caller | none | no FCR value in observation | source-verified |

## Complete trace

Weight, condition and reserve changes persist after the tick and feed-for-gain/phase/heat math affect production. However, gain-per-kg and herd ration status have no live caller (RF-04) and species keys diverge between growth and calibrated tables (RF-05).

## Findings raised in this stage

- **RF-04 (Low) — FCR not observable.**
- **RF-05 (Low) — species-key divergence.**
