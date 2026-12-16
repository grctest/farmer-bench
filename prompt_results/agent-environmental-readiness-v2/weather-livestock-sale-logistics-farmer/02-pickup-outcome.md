# Stage 2 - Pickup outcome

## What works (source-verified)

- `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` is a bounded model: welfare below the published minimum adds refusal risk, weather severity is `min(1, max((precip-8)/20, (tMax-32)/8))`, a base 3% miss chance rises by 4% for welfare and 25% x severity for weather, and severity >= 28 mm rain or >= 35 C forces a miss. The seeded `uniform` draw is keyed by (seed, day, year/phase, item id), so it is deterministic and replayable.
- The Night settlement (`livestock.ts` lines 660-730) calls it on the due day with that day's `runWx` (regime-aware weather), so heavy rain and extreme heat really cause misses.
- A miss reduces the amount by `penaltyPct` and reschedules the item three days out with a `PROCESSOR_PICKUP_MISSED` notice.

## Gaps for an agent

- The risk band shown pre-sale uses exact future weather (stage 6), while the actual miss is a seeded draw - the agent sees more than it should, but not the probability.
- The forced-miss ceiling (28 mm / 35 C) is unpublished.

## Verdict

**Functional**: weather drives missed pickups with settlement.
