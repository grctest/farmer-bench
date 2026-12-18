# Cold-wet-newborn farmer - environmental readiness audit (re-audit)

Prompt 24 of the environmental-readiness set. Lens: rain, cold and dry bedding
decide newborn survival, and brooders and creep zones protect young stock.
Fixed seed, 365 days, public tools.

This is a **re-audit after remediation**: every claim was re-checked against
current `src/`, and the previous report was treated as possibly stale in both
directions. Static audit only - lat.md docs, README.md and source were read; no
tests, full check chain or 365-day simulation was run.

Evidence labels: **source-verified** (read in current source),
**committed-artifact** (committed data/reference file), **runtime-probed**
(none in this report), **historical** (carried from the previous report without
re-probing).

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-cold-wet-assessment.md](02-cold-wet-assessment.md) |
| 3 | [03-bedding-dry-zones.md](03-bedding-dry-zones.md) |
| 4 | [04-brooders.md](04-brooders.md) |
| 5 | [05-creep-zones.md](05-creep-zones.md) |
| 6 | [06-mortality-settlement.md](06-mortality-settlement.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

**Live but mis-targeted and partly unobservable.** The assessment chain is real:
`assessColdWetNewborn`, `assessBrooder` and `assessCreepZone` exist and the Night
husbandry pass applies them to health, output and head loss, with the herd's
book value written down afterwards. But the head count they charge is a stale,
non-decrementing newborn figure (or the whole herd), the paid `check_brooder`
chore sets a brooder temperature the assessor rates cold from day 4, bedding has
three disagreeing readers, and creep warmth never reaches tracked animals. The
committed `cold-wet-newborn-farmer` lens counterfactual is a generic herd
health/value patch shared with eleven other lenses, so it cannot validate this
lens.

Counts: prior findings 6 - 0 fully resolved, 1 partially resolved, 5 still open.
New findings 11. Open total 17: **3 High, 9 Medium, 5 Low** (one Medium is the
partially resolved prior M2).

## Key sources

`src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn`, `#assessBrooder`,
`#assessCreepZone`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`,
`#newbornHeadFor`, `#beddingDryFor`, `#beddingAgeDays`, `#BEDDING_DRY_DAYS`;
`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`;
`src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`;
`src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `#recordHerdBirth`;
`src/farmbench/engine/species-husbandry.ts#performSpeciesChore`,
`#advanceSpeciesChoresNight`; `src/farmbench/engine/observe-alerts.ts` (newborn
alert, lines ~1787-1814); `src/farmbench/engine/observe-views.ts` (bedding,
lines ~4200-4233); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
(microclimate, lines ~1183-1306); `src/farmbench/runner/lifecycle-drivers-environmental.ts`
(cold-wet lens, lines ~895-898); `lat.md/livestock.md#Herds`,
`lat.md/nutrient-herd-detail.md#Body condition and hazards`,
`lat.md/nutrient-herd-detail.md#Reserves and mortality`,
`lat.md/environmental-systems.md`, `lat.md/weather.md`.
