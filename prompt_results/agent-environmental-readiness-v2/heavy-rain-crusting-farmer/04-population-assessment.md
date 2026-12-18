# Stage 4 - Population assessment

Design basis: `lat.md/crops.md#Planting timing and weather losses`,
`lat.md/tool-domains.md#Result codes`.

## What works (source-verified)

- `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS` (lines 484-542)
  publishes a threshold, target and deadline for corn, soybean, oats, barley,
  pumpkin, canola, potato and sugar beet, with derivation comments.
- `#replantTriggered(cropId, plantsPerAcre, plantingDay)` (lines 559-576)
  validates inputs, requires `plantingDay <= deadlineDay` and
  `plants < threshold`.
- `src/farmbench/tools/registry/observability.ts#getReplantAdvice` (lines
  2731-2813) reports `emergedPlantsPerAcre`, `targetPlantsPerAcre` with
  `targetSource` (`planted` or `trigger_table`), `crustLossPct`,
  `replantRecommended`, `hailReplantRecommended` and `replantFeasible` (season
  GDD remaining). It converts the stand's run day to Jan day-of-year before the
  trigger, which is the correct coordinate conversion.
- `src/farmbench/engine/varieties.ts#remainingSeasonGddForDay` is the shared
  feasibility basis for advice and rescue economics.

## Gaps for an agent

- Zone blind spot (H1): `getReplantAdvice` reads only `field.cropStand`
  (line 2747). Its provider schema still advertises `zone_id` in the committed
  tool reference `docs/reference/tools/observe.json`, but the handler never
  reads it and does not echo it as ignored, so a zone-scoped request silently
  returns whole-field data. `get_zone_detail`'s `stage` also comes from
  `field.cropStand` (observability.ts line 1344), so it is `null` for every
  zone on a zoned field, and `get_zone_alerts` only reports pest/disease/spray
  stress (`src/farmbench/engine/zone-observability.ts`, lines 559-622). No tool
  exposes zone emerged population, target, crust state or replant verdict.
  Re-audit correction: zone stand stage and quality do leak through
  `get_crop_guide` strips (observability.ts lines 1902-1920) and NAV zone lines
  (zone-observability.ts lines 190, 231), so the blind spot is the decision
  readout, not literally every field.
- Fresh rain (M1): the advice computes crust loss from
  `stand?.crustRain48hMm ?? 0` (line 2769-2772) and lists caller
  `rainMmLast48h` in `ignoredCallerFields` (2753-2756). It also prefers the
  persisted `stand.crustLossPct` over a fresh recomputation (2799-2800), so an
  older smaller event masks a larger fresh storm. `rainMmLast48h` now exists on
  the field (`weather.ts` lines 151-169, published by `get_field_status` lines
  655-658), so the fix is a state read, not a new accumulator.
- Sticky verdict (M4): `replantRecommended` is only ever written when true
  (`agronomy.ts` line 1972, applied by `crop-zones.ts#withStandTelemetry` lines
  1802-1814). Nothing clears it when population recovers, when the deadline
  passes, or when a roll breaks the crust; the harvest or a new stand is the only
  reset. The advice prefers the persisted value over `trigger && feasible`
  (line 2801-2802), and `plant_field` treats it as a failed stand
  (`registry-work-order-planting.ts` lines 845-847).
- Deadline semantics (M3): the trigger's `deadlineDay` is compared with the
  stand's **planting day** (`crop-zones.ts` line 1896, observability line 2766),
  not the day the decision is made. The table comments (potato "leaving a replant
  work window", sugar beet "so a crust-killed stand can still be rebound and
  replanted") describe a replant-window deadline. A stand planted before the
  deadline keeps triggering all season; a stand planted after it never triggers.
- The advice publishes neither the threshold nor the deadline it evaluated, and
  `replantRecommended` can be true while `replantFeasible` is false (the
  persisted flag wins). The generic `crop:crust` alert carries no deadline,
  unlike the canola alert (L8).
- Canola alert deadline (L7): `canolaCrustAlertDeadlineRunDay`
  (`observe-alerts.ts` lines 306-310) uses the final planting day (Jan 140,
  `timing-curves.ts` lines 960-991), while the trigger deadline is Jan 115
  (`REPLANT_TRIGGERS.canola.deadlineDay`). The alert publishes both
  (`replantDeadlineDay`, lines 1538-1545) and can tell an agent to replant after
  the trigger no longer recommends it.

## Verdict

**Exposed but not reliable.** On a whole-field stand the numbers are correct on
persisted state; the trigger coordinate, stickiness, deadline basis and
zone-blindness mean an agent cannot trust the verdict as a decision input.
