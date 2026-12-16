# Beekeeper-coordination bloom-spray farmer - environmental readiness audit

Lens: spraying blooming crops beside hives poisons colonies and docks standing,
and coordination should change the outcome. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-application-legality.md](02-application-legality.md) |
| 3 | [03-off-target-drift.md](03-off-target-drift.md) |
| 4 | [04-colony-poisoning.md](04-colony-poisoning.md) |
| 5 | [05-coordination.md](05-coordination.md) |
| 6 | [06-standing-yield.md](06-standing-yield.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Bloom-spray pollinator gates, directional drift, colony drift damage, the
12-point beekeeper fallout and the free field-wide notice all work, and the
notice really suppresses damage. Weak points: the bee-hazard yield factor is a
flat boolean 0.88, the notice is free and field-wide with no timing or
least-toxic requirement, and the apiary read can miss adjacency. No High;
three Medium, two Low.

## Key sources

`src/farmbench/engine/application-constraints.ts#pollinatorAllowed`,
`#driftOffTarget`; `src/farmbench/engine/bees.ts#createApiarySystem`,
`#updateColony` (lines 1205-1257), `#beeDriftExposureFactor`;
`src/farmbench/engine/apiary-quality.ts#beekeeperFallout`,
`#driftExposureForPlacement`; `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`;
`src/farmbench/engine/crop-completion-harvest.ts` (lines 260-280);
`src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`,
`#pollinatorNoticeActive`, `#POLLINATOR_NOTICE_VALID_DAYS`;
`src/farmbench/tools/registry-work-orders.ts` (line 2156);
`lat.md/compliance-trade.md#Application label checks`.
