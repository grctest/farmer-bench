# Gate 3 - Progressive and bounded

Fatigue, health, walk freshness, deterrence and predation losses must worsen under explicit clamps.

| Trace item | Evidence |
|---|---|
| Public tool | Walk chore, care tools, Night predation. |
| Handler | `guardianWalkReduction` (species-husbandry.ts:590-634), `predationRisk` (predation.ts:368-434). |
| Progressive rule | Walk freshness is linear: `max(0, 1 - ageDays/30)` (`GUARDIAN_WALK_FRESH_DAYS = 30`, species-husbandry.ts:58, 602). Health factor `max(0,min(1,(health-40)/30))` (607-609). Yard flags fail closed (617-632). |
| Bounds | Deterrence ceiling 0.55 (633); combined assignment product `1-(1-a)(1-b)` (predation.ts:290); nightly risk clamped to `min(0.2, ...)` (429-432); events capped `MAX_PREDATION_EVENTS = 24` (114, 696-698); controls capped 8 (115, 499-501). |
| Persistence of decay | Stamps are absolute ordinals, so decay survives day/tick/year boundaries (601). |

## Verdict: Fully functional
Freshness decays to zero over 30 days with no free reset, health below 40 removes all deterrence,
the risk product is explicitly clamped, and records are bounded. A stale or skipped walk provably
decays deterrence.
