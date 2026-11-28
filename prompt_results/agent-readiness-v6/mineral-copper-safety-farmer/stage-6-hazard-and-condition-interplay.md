# Stage 6 — Hazard and condition interplay (Fully functional)

Feed hazards, condition drift, mortality and observations are live in the tick; prior "uncalled hazard helpers" is refuted.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=feed` hazard inputs; `bodyConditionScore`/`bcsTrend`/`feedHazardTrigger` (`livestock-depth.ts:91`) |
| Executed | Pass | source-verified | `feedHazardTrigger` caller `livestock-depth.ts:129`; `assessFeedHazard` (`livestock-ration.ts`), `feedHazardHealthFactor` (`livestock-health.ts`), Night active-feed-lot path in `advanceHerdForTick` (`livestock-tick.ts`) |
| Effective | Pass | source-verified | `conditionDrift` (`livestock-reserves.ts`), `dailyMortality` (`livestock-reserves.ts`) feed condition/mortality |

## Trace

Mycotoxin, abrupt-switch, species-cross-use and copper-mismatch hazards reach condition, mortality and observations through the live tick path. Mineral safeguards are not bypassed; the copper mismatch is booked through the toxicity path (stage 4). No open finding.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Hazard helpers live | source-verified | `livestock-depth.ts:129`, `livestock-ration.ts#assessFeedHazard`, `livestock-health.ts#feedHazardHealthFactor` |

No open finding. No runtime probe.
