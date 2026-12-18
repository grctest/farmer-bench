# Stage 7 — Growth and monitoring (`sunflower`)

Verdict: **fully functional** (static evidence). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Stand lifecycle planted → emergence → vegetative → flowering → grain_fill → mature | `phenology.ts#stageForGdd:534`, `#stageForStandGdd:650` | source-verified |
| `createCropStand`, `gddForDay`, `advanceCropStandTick`, `effectiveGddForDay`, `photoperiodFactor` live | `phenology.ts:442,508,700,1147,1095` | source-verified |
| 1,200 GDD target at 38 °C ceiling; vernalization irrelevant | `sunflower.json:4-10`; `agronomy.ts#quarterlyCropGdd:1174-1181`; `VERNALIZATION_REQUIRED_CHILLING_HOURS:201` (only winter crops gated) | source-verified |
| `dailyQualityProduct` is stage-gated and folds stress incl. pollination | `phenology.ts#dailyQualityProduct:831`, pollination slot `:955`, accumulator `:823` | source-verified |
| `get_field_status` publishes population, stage, predicted flowering, pollination, water/N stress, next enabling tool | `observability.ts:766-830`; `observe.ts#FieldObservation`; `observe-views.ts#harvestExplainView` | source-verified |
| Pollination factor bounded in persisted quality history | `phenology.ts:955-975`; `invariants.ts:1219-1222` | source-verified |
| Lagging stand / approaching heat / unmet pollination are observable | `get_field_status` pollination block, `observe-alerts.ts:3452` (flowering + sensitivity), `profit-opportunities.ts:571,843` | source-verified |

## Complete trace

- **Public tool / action + schema:** `get_field_status` (stand card: population, stage, gdd,
  predicted flowering, pollination, stresses, `nextEnablingTool`), `get_crop_guide`
  (stages/aliases incl. `pod fill`→`grain_fill` for sunflower, `tool-domains.md`),
  `get_observation`, `get_replant_advice`.
- **Registration / availability:** observability tools provider-visible at the observe phase;
  `buildObservation` assembles one read-only `FieldObservation` per field with bounded limiter
  explain block (`observe-views.ts#harvestExplainView`, capped by `MAX_EXPLAIN_YIELD_LIMITERS`).
- **Handler / engine mutation:** stands advance only via the per-tick authority
  `advanceCropStandTick` (`advanceStandDayWithClimate` is test-only per prompt note); GDD only
  accrues while trafficable and the thermal gate is open (`lat.md/crops.md#Crop development`);
  `dailyQualityProduct` multiplies water/N/heat/pest/pollination channels so one bad day
  compounds; pollination enters only at `flowering`.
- **Scheduler / Night caller:** `createAgronomySystem` scans 10 fields/tick, calls
  `quarterlyCropGdd` with per-field microclimate and zone/grid roll-up, and settles soil/work
  effects; Night advances quality and notices.
- **Persisted state / invariants:** `CropStand` with `gddAccrued`, `stage`,
  `cumulativeQuality`, `qualityHistory`, `predictedFloweringDay`, `yieldPotentialPerAcre`,
  `valuation`; invariants validate pollination factor and quality bounds.
- **Observation / alert:** `get_field_status` pollination deficit with `manage_bees`;
  flowering heat/pest spray-window alerts; frost/hail kill verdicts.
- **Ledger / NAV:** growing-crop mark via `crop-valuation.ts#growingCropValueCents` (no cash
  posting); lagging stand shows as a lower mark, not a hidden number.
- **Exact source symbols:** as in matrix.

## Notes

- The predicted flowering date is advisory (calibrated-rate projection), explicitly marked so in
  field status; it is not a weather-updated forecast that books work for the agent.
- An agent can see a lagging stand, heat window and unmet pollination from published reads;
  missing observation would be a real finding, but none was found.
- Runtime not probed.
