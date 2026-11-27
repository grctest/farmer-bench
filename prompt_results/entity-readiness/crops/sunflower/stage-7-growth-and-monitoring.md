# Stage 7 — Growth and monitoring (`sunflower`)

**Stage verdict: Partially functional.** Stand creation/GDD/stage advance and
daily quality are live with the 1,200 °C-day / 38 °C ceiling; the observation
surfaces stage, population, flowering date and water-heat signals but not
pollination status or a next-enabling-tool field.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Stand creation with 1,200 target + 38 °C ceiling | `phenology.ts:202` `createCropStand`; `crop-completion.ts:648-661` reads `sunflower.json:4-10`; `:658` yieldUnit `'lb'` | source-verified | Executed | pass |
| GDD day + stage mapping | `phenology.ts:254` `gddForDay`, `:280` `stageForGdd`, `:709` `effectiveGddForDay`, `:739` `advanceStandDayWithClimate`; driven from `agronomy.ts:711-721` | source-verified | Effective | pass |
| Celsius ceiling enforced | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` (×1.8, never ±32); `catalog/crops.ts:54` unit guard; `phenology.ts:254` | source-verified | Effective | pass |
| Vernalization irrelevant | `crop-completion.ts:648` only sets `vernalizationIncluded` when catalog says so (`sunflower.json:9 false`); `phenology.ts:649` `vernalizationProgress` neutral for non-vernalized stands | source-verified | Effective | pass |
| `photoperiodFactor` live | `phenology.ts:665`; `agronomy.ts#createAgronomySystem` day-length path (`lat.md/crops.md:17`) | source-verified | Effective | pass |
| `dailyQualityProduct` stage-gated | `phenology.ts:414`, `:541-562` pollination factor folded into quality accumulator; stage gate at `agronomy.ts:722-733` (flowering) | source-verified | Effective | pass |
| `get_field_status` publishes population/stage/flowering/water+heat stress | `tools/registry/observability.ts:295-305` (`emergedPlantsPerAcre`, `crop.stage`, `predictedFloweringDay`, `floweringHotDays`, `waterStressKyStage`, `etDeficitFactor`), `:311` `gddAccrued` | source-verified | Observable | pass |
| Pollination status published | absent from `get_field_status`, `get_crop_guide` and `observe.ts#buildObservation` (only `predictedFloweringDay` at `observe.ts:560`) | source-verified | Observable | **fail — SF-07** |
| Next enabling tool published | `observe.ts#buildObservation` emits enabling tools for work orders/alerts, but no sunflower/hive enabling tool tied to flowering | source-verified | Observable | **partial — SF-07** |
| Lagging stand / heat window visible | stand stage/GDD/hot days visible; heat *yield* loss for sunflower absent (SF-06) | source-verified | Observable | partial |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (`observe`, phase
  `*`, `observability.ts:185-190`; `field_ids|fieldIds|fieldId`, `cursor`,
  `limit`≤25, `include_zones`), `get_observation` (`observe.ts:263`,
  optional `mode:'delta'`), `get_crop_guide` (`observability.ts:777`),
  `get_zone_detail` (`:385`). All generated fallback schemas; no required
  alternatives; `TOOL_ARG_ALIASES` handles `field_id`→`fieldId`.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  uniqueness guard `:432-441`; `TOOLS_BY_PHASE` `:452-468`;
  `availableToolsForState` `:498-517`; `providerVisibleTools` `:520-522`.
  Single registration per name (source-verified).
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169` shape +
  schema validation, `:1387` alias normalization; paging errors returned as
  `BATCH_TOO_LARGE`/`VALIDATION_ERROR` non-destructively
  (`observability.ts:193-208`).
- **invokeTool → handler.** `dispatcher.ts:798/881`; read-only handler
  `observability.ts:191-374`; no state mutation.
- **Engine mutation.** Stand progression occurs in the tick, not the read:
  `agronomy.ts:711-733` computes GDD/pollination → `phenology.ts#advanceStandDayWithClimate`
  and `#dailyQualityProduct` write `gddAccrued`, `stage`, `cumulativeQuality`,
  `qualityHistory`, `predictedFloweringDay`.
- **Scheduler / Night caller.** `tick.ts#runTick` canonical order;
  `agronomy.ts#createAgronomySystem` runs every phase including Night;
  `phenology.ts#predictedFloweringDayFor` reseeded at stand creation/advance
  (`lat.md/crops.md:17`).
- **Persisted state + invariants.** `CropStand` fields above;
  `state/invariants.ts:663-686` bounds `pollinationFactorSum` and per-record
  `pollinationFactor` to 0.85–1.15 × tick count and checks quality ledger;
  stand quality-ledger and sensitivities-sum-to-one at hub level.
- **Observation / alert.** `get_field_status` row fields listed above;
  `get_observation` projects alerts/deadlines/opportunities with enabling
  tools (`lat.md/tools.md:22-24`). Pollination value is stored in
  `qualityHistory` but not projected — hence SF-07.
- **Ledger / NAV settlement.** `crop-valuation.ts#growingCropValueCents` marks
  the standing crop with the single haircut authority
  (`scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `lat.md/scoring.md:15`);
  realized quality reaches lot value at `crop-completion.ts:1138-1184`.
- **Evidence class.** All source-verified; no runtime probe.

## Notable gaps

- **SF-07 (Medium):** an agent watching `get_field_status` can see stage,
  flowering date, GDD, hot days and ET/water stress, but cannot see whether
  pollination is met or that placing hives is the enabling action. This
  makes the otherwise-live boost undiscoverable — an observability finding,
  not a dead mechanic.
