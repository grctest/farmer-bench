# Gate 07 — Recoverable at real cost

Every remedy is reachable, bounded, and charged once; none restores full value free or erases history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Treat course | real product cost and clock | src/farmbench/engine/livestock-health.ts#recordTreatment |
| Clean sprayer | rinsate plus labor charged | src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer |
| Shop repair | parts, labor, downtime charged | src/farmbench/engine/shop.ts#completeRepairJob |
| Dry lot | energy cost with bounded gain | src/farmbench/engine/drying.ts#estimateDrying |
| Replant | input cost under fitness curve | src/farmbench/engine/timing-curves.ts#finalPlantingCoverage |
| Cull head | write-down with no mint | src/farmbench/engine/livestock-value.ts#removeHeadAndValue |
| Remove block | removal keeps history | src/farmbench/engine/perennial-blocks.ts#removeBlock |
| Dispose duty | method cost charged once | src/farmbench/engine/predation.ts#DISPOSAL_METHODS |
| Net honesty | net NAV nets cost vs gain | src/farmbench/engine/machinery.ts#repairNetNavCents |
| No double heal | retry cannot re-apply gain | src/farmbench/engine/finance.ts#isCustomWorkSettled |

Verdict: Pass

Evidence class: source-verified
