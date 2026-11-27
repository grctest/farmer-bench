# Stage 3 — Timed AI (partially functional)

Night resolution is live, seeded on the `breeding.conception` stream, weather-derived and one-time; its interval is wrong for year-end protocols and it ignores genetics sire selection.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | no separate tool — Night system `advanceReproductionNight` `engine/advanced-reproduction.ts:214` |
| Reachable | Pass | source-verified | live caller `src/farmbench/engine/labor-system.ts:6,690` |
| Executed | Pass | source-verified | `advanceReproductionNight` loops incomplete protocols where `now >= aiYearIndex*365+aiDay` |
| Effective | Pass | source-verified | `chance = conceptionProbability({semenSku:'standard',heatDetection:'synchronized',tMaxC:aiWx.tMaxC}).probability`; `succeeded = draw < chance*efficacy`; sets `breeding:{status:'bred',daysBred:0,species}` only if still open |
| Observable | Pass | source-verified | protocol marked `completed:true,succeeded` on the seam |
| Settled | Pass | source-verified | no Night cash posting for AI itself (fee was booked at scheduling) |
| Repeatable | Pass | source-verified | draw at index 0 with `rngPhaseCoordinate(aiYearIndex,'night','sync_ai',herdId)` |

## Trace

Weather is read via `weatherForRunDay({seed, climate?, yearIndex: protocol.aiYearIndex, day: protocol.aiDay})`, so a hotter AI day lowers `chance` even with the best protocol. `uniform(seed,'breeding.conception',protocol.aiDay,phase,0)` isolates the draw. A natural service in the meantime is not overwritten (`stillOpen` check).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Live Night caller | source-verified | `labor-system.ts:690` |
| Conception stream isolation | source-verified | `advanced-reproduction.ts#advanceReproductionNight` :~245 |
| Genetics helpers not on live path | source-verified | `advanced-reproduction.ts` imports `conceptionProbability` from `livestock-ration.ts`, not `syncProtocolConception` |

Findings: AR-02, AR-03. No runtime probe.
