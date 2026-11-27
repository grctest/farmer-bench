# Stage 6 — Hazard and condition interplay (fully functional)

Feed hazards, condition drift and mortality helpers have live tick or tool callers; mineral safeguards are not bypassed.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=feed` (`registry-livestock.ts:524`), `manage_dairy`/animal-care actions |
| Reachable | Pass | source-verified | livestock domain |
| Executed | Pass | source-verified | `assessFeedHazard` (`livestock-ration.ts:313`) called at `registry-livestock.ts:524`; `feedHazardHealthFactor` (`livestock-health.ts:149`) called at `livestock-tick.ts:1097` |
| Effective | Pass | source-verified | `feedHazardTrigger` (`livestock-depth.ts:91`), `conditionDrift`/`dailyMortality` (`livestock-reserves.ts`), `bodyConditionScore`/`bcsTrend` (`livestock-depth.ts`) |
| Observable | Pass | source-verified | hazard notes and condition in observation |
| Settled | Pass | source-verified | condition/health changes persisted |
| Repeatable | Pass | source-verified | seeded |

## Trace

The prompt's warning that some hazard helpers may lack live callers is **refuted for the telemetry path**: `assessFeedHazard` and `feedHazardHealthFactor` have live tool/tick callers. Mycotoxin, abrupt-switch, species-cross-use and copper-mismatch hazards reach condition and health through these seams, and `applyCopperPoisoning` still applies its separate 28-day withdrawal.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Hazard helpers have live callers | source-verified | `livestock-tick.ts:1097`, `registry-livestock.ts:524` |

No finding at this stage. No runtime probe.
