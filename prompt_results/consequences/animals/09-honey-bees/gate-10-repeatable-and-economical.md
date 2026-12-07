# Gate 10 - Repeatable and economical

A second season/colony cycle must reach terminal state without harness faults; guard paths fail
safely; support cost is separate from economic viability.

| Trace item | Evidence |
|---|---|
| Second cycle | High-water ids prevent reuse (apiary-gates.ts:42-59); split creates a daughter with a fresh id (registry-livestock-bees-actions.ts:1097); winter survivors repopulate (apiaryWinterSurvivors, bees.ts:4). |
| Fail-safe | Dead colony refused at sale and writable to dispose (bees.ts:1959-1973); split gate publishes blockers (apiary-gates.ts:87-124); mite/health/population clamped (bees.ts:422-446). |
| Economics | Honey revenue by grade x oversupply (`resolveHoneyOversupply`, bees.ts:507-554) + pollination fees; costs are feed, doses, water/haul, moves, storage. |
| Multiplier | `HONEY_OVERSUPPLY_DISCOUNT_SHARE = 0.25`, `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK = 3` (bees.ts:457-460). |

## Verdict: Partially functional
The cycle repeats and guards fail safely. Economic truth is undermined at the hive-sale exit (B1) and drift observation (B2). No harness fault was found in source.
