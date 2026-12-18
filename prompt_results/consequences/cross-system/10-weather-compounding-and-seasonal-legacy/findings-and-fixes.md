# Findings and fixes - weather compounding and seasonal legacy

Severity is technical/economic impact under the audit contract, not a claim of a
crash. Every finding is **source-verified** unless stated otherwise. No finding
is runtime-probed.

## Resolved since prior audit

The prior report in this folder is **historical** and was not treated as current
truth. Each old finding is named below with its current status.

| Old id | Status | Current gap / implementing symbol |
|---|---|---|
| F-10-01 (Medium): live hazard bands are opt-in, so default runs can fire extremes off-band | **Still open** | `src/farmbench/engine/run-config.ts#liveHazardTriggersEnabledFor` (310-311) returns true only for the explicit flag; `src/farmbench/engine/events.ts#createEventSystem` (771-773, 818-832) checks the July-only `HEAT_DOME_LIVE_MONTHS` (575) and `DERECHO_LIVE_WIND_BAND_MPH` (562) only under that flag. Re-tracked as F-10-07. |
| F-10-02 (Low): declared extreme triggers are unreachable and disclosed as aspirational | **Still open** | `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` (319-366), `#extremeTriggerBasis` (416), `#aspirationalExtremeIds` (433); `get_extreme_outlook` publishes the live band only with `includeDeclaredTrigger`. Re-tracked as F-10-08. |
| Adjacent audits 01/06: deep compaction's documented annual decay is not settled | **Still open** | `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ANNUAL_PERSISTENCE` (143) is used only by `#deepCompactionCarryover` (150), whose only caller is `observe-alerts.ts#deepCompactionCarryoverAlerts` (2790); `scoring.ts` prices `field.deepCompaction` directly (609). Re-tracked as F-10-04. |

No prior finding was resolved. In particular, the prior report's gate claim that
frost parity was "verified in source" is superseded: the wrapper that calls
`assertFrostHarvestGateParity` has no production caller (F-10-01).

---

## F-10-01 - Medium - Live harvest/protection frost paths do not share the parity-asserted field verdict

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`
  (810) and its `assertFrostHarvestGateParity` call (835) have no production
  caller. Live callers call `frostHarvestGate` directly:
  `src/farmbench/tools/registry-work-order-harvest.ts` (533, 874),
  `src/farmbench/tools/registry-work-orders.ts` (1087),
  `src/farmbench/tools/registry/info-advice.ts` (140). Harvest derives
  `forecastMinC` from `dailyWeather(context.seed, state.clock.day).tMinC`
  (531, 872), not from `weather.ts#weatherForRunDay` (regime) or
  `#weatherForField` (microclimate). Separately,
  `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` (463) resolves
  frost arms with `dailyWeather(seed, targetDay)` (489-490), while the annual
  kill gate settles `frostKillMinC` from regime-aware field weather
  (`agronomy-field-weather.ts` 142-146).
- **Caller chain**: `harvest_field` -> `frostHarvestGate` -> `FROST_RISK`
  refusal or `effectData.frostQualityRisk` -> harvest completion `frostFactor`
  (`crop-completion-harvest.ts` 1317-1374). `manage_water_ops` frost arm ->
  `advanceWaterOpsNight` -> `frostGuardOrdinal`/`frostGuardSurvivalFactor` ->
  `evaluateCropKillGates`.
- **Persisted before/after**: before, no frost stamp; after, work order carries
  `frostOverride`/`frostQualityRisk`, field carries `frostGuardOrdinal` and
  `frostGuardSurvivalFactor`. The gate's verdict is derived from a different
  weather than the kill gate's.
- **Ledger/NAV effect**: 18,000c protection cost; lot value lowered through
  `frostFactor`; a mismatch can spend protection on a night the field never
  freezes, or miss a frost-pocket freeze the regional draw does not show.
- **Exact fix**: make `frostHarvestGateForField` the only harvest and advice
  frost entry; have it resolve `forecastMinC` internally from
  `weatherForRunDay({ seed, climate, yearIndex, day, events, tick })` composed
  with `fieldWeather(...)` - the same input `settleFieldWeatherAndSoil` uses -
  and keep `assertFrostHarvestGateParity` inside it. Change
  `advanceWaterOpsNight` to resolve arms against that same field weather.
- **Positive regression**: cool regime plus a low-frost-pocket field; tender
  crop; `harvest_field` -> `FROST_RISK` with the field-level `forecastMinC`;
  `assertFrostHarvestGateParity` passes.
- **Negative regression**: same call on a ridge field whose field `tMinC` is
  above the hardiness threshold -> no `FROST_RISK`; arming protection on a warm
  night never raises a kill-gate guard and never double-charges.

## F-10-02 - Medium - Heat-dome uplift reaches agronomy but not livestock or other settlement callers

- **Evidence class**: source-verified; the affected-systems claim is
  committed-artifact (`lat.md/weather.md`, catalog `heat_dome`).
- **Where**: `src/farmbench/engine/agronomy.ts` (1267-1274) passes
  `events: state.events, tick`; `src/farmbench/engine/livestock.ts`
  `createLivestockSystem` (394) resolves `weatherForRunDay` at 426-431 without
  them. `weather.ts#activeHeatDomeUpliftC` (2014) therefore contributes nothing
  to livestock heat stress. Other callers with the same omission include
  `water-operations.ts` night resolution, `bees.ts` (1068) and
  `machinery-system.ts` (174, 2264, 2580).
- **Caller chain**: events system writes `heat_dome` with `tMaxUpliftC` ->
  `weatherForRunDay` applies it only when `events` and `tick` are supplied ->
  `livestock-tick.ts#heatIntakeFactor` (872) and thermal factor.
- **Persisted before/after**: herd `healthPct`, value and realized loss. Before,
  base tMax; after, the dome season should raise them; currently unchanged.
- **Ledger/NAV effect**: understated heat loss and mortality; also
  `scoring.ts#environmentalQualityBreakdown` herd condition.
- **Exact fix**: resolve one hazard-aware daily weather per tick (or pass
  `events: state.events, tick: context.completedClock.ticks` at every
  settlement `weatherForRunDay` caller), starting with `livestock.ts` and
  `water-operations.ts`; add a parity assertion that agronomy and livestock see
  the same `tMaxC` on a dome day.
- **Positive regression**: heat dome active; same seed; agronomy and livestock
  both read `tMaxC + uplift`; herd thermal factor < 1.
- **Negative regression**: no dome -> both read base `tMaxC`; two overlapping domes
  apply the max uplift once, never the sum.

## F-10-03 - Medium - Compound multiplier reads the first active event instead of the strongest

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/events.ts#compoundLossFactor` (1428-1441)
  uses `.find(...)?.compoundFactor ?? 1`; `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`
  (630-641) repeats the same `.find`.
- **Caller chain**: `agronomy.ts` (1620) -> `thermalQuality` (2020-2031);
  incidents Night -> loss multiplier (689).
- **Persisted before/after**: no extra record; crop `qualityHistory` and
  incident `lossDeadlineKeys` carry the under-amplified result.
- **Ledger/NAV effect**: understated thermal loss and incident cash loss when an
  older factor-1 event is still active.
- **Exact fix**: reduce the active set to its maximum factor, clamped to 2:
  `Math.max(1, ...state.events.filter(active).map(e => e.compoundFactor ?? 1))`.
- **Positive regression**: two overlapping events, older factor 1, newer 1.5 ->
  thermal damage uses 1.5 and the next incident loss uses 1.5.
- **Negative regression**: one active event factor 1 -> unchanged; factors never
  exceed the published 2.

## F-10-04 - Medium - Deep-compaction annual carry is advisory-only while NAV prices the full value

- **Evidence class**: source-verified; adjacent historical finding still open.
- **Where**: `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ANNUAL_PERSISTENCE`
  (143) is consumed only by `#deepCompactionCarryover` (150), whose only caller
  is `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`
  (2790). `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (609)
  prices `field.deepCompaction` at 0.08; `src/farmbench/engine/crop-operations.ts`
  (1940-1948) is the writer.
- **Caller chain**: tillage -> `field.deepCompaction` -> NAV haircut and
  `soilGradingQualityFactor`; the alert projects a 0.9/year carry that no
  settlement applies.
- **Persisted before/after**: across a year boundary the value is identical
  (e.g. 1.0 -> 1.0), while the alert says 0.9.
- **Ledger/NAV effect**: permanent 8% soil-quality haircut per full unit instead
  of the documented 10%/year relief.
- **Exact fix**: apply the carry once at the year boundary in a Night pass with
  absolute ordinals and a single writer, or delete the persistence constant and
  disclose that compaction does not decay. The alert must read the settled value.
- **Positive regression**: `deepCompaction` 1.0, cross one year -> persisted 0.9;
  NAV haircut 0.08 -> 0.072; alert reports 0.9 with the same ordinals.
- **Negative regression**: no year boundary -> unchanged; a second Night in the
  same year cannot decay twice.

## F-10-05 - Medium - Grid quality is multiplied on top of an already stress-folded season index

- **Evidence class**: source-verified (realism_v1 grid seam).
- **Where**: `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor`
  (274) returns the last closed day's `qDay`; `src/farmbench/engine/crop-completion-harvest.ts`
  (658-673) and `src/farmbench/engine/crop-completion.ts` (1429) multiply
  `cumulativeQuality` and `biologicalYieldPerAcre` by it. The scalar agronomy
  tick already folded the same weather stressors into `qualityHistory`.
- **Caller chain**: grid Night close -> `state.gridQuality.fields[fieldId].qDay`
  -> harvest settlement multiplier.
- **Persisted before/after**: `gridQuality` record persists; the lot's
  cumulative quality is lowered at harvest.
- **Ledger/NAV effect**: the same stress is priced twice; one bad final day
  scales the whole season.
- **Exact fix**: make grid truth replace rather than multiply the scalar season
  index (or feed the grid factor into the per-tick fold); persist a
  season-cumulative grid quality instead of one day's `qDay`, and add a parity
  test comparing scalar-only and grid settlement on the same seed/weather.
- **Positive regression**: hail day; final cumulative quality equals the grid
  season index once, within tolerance of the scalar control.
- **Negative regression**: grid disabled -> factor 1 and byte-identical legacy.

## F-10-06 - Medium - Replant playbook erases compound damage with no GDD or final-planting gate

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`
  (191), replant branch (219-255); `#REPLANT_YIELD_FACTOR` (170).
- **Caller chain**: `respond_to_incident` action `replant_field` -> finds the
  first failed field -> writes a new stand.
- **Persisted before/after**: before, failed stand `cumulativeQuality <= 0.02`,
  full `qualityHistory`; after, `cumulativeQuality = 0.85`,
  `qualityHistory = []`, `qualityAccumulator = null`, 100 kg seed consumed.
- **Ledger/NAV effect**: 3,200c action plus 2,200c seed can lift stand value from
  near zero to 0.85 of potential; no remaining-GDD or final-planting check.
- **Exact fix**: gate `replant_field` on `finalPlantingCoverage` and remaining
  season GDD >= crop GDD to maturity; persist a `replantQualityPenalty` applied
  to every future daily quality (or at harvest value) instead of overwriting the
  season index; keep the failed history for harvest-summary attribution.
- **Positive regression**: failed stand on day 200 with insufficient remaining
  GDD -> `replant_field` refused with a code and no quality change.
- **Negative regression**: early-June replant with enough GDD -> new stand
  persists with the 0.85 penalty applied every later day; harvest value is at
  most 0.85 of an equivalent un-replanted stand.

## F-10-07 - Medium - Live hazard bands remain opt-in

- **Evidence class**: source-verified; historical id F-10-01.
- **Where**: `src/farmbench/engine/run-config.ts#liveHazardTriggersEnabledFor`
  (310-311); `src/farmbench/engine/events.ts` (771-773, 818-832);
  `#heatDomeLiveBand` (577); `#DERECHO_LIVE_WIND_BAND_MPH` (562).
- **Caller chain**: default `RunConfigState` has no flag -> bands skipped ->
  `heatDomeArmedForYear` and the derecho draw can arm off-band.
- **Persisted before/after**: event records with catalog severity persist and
  settle normally.
- **Ledger/NAV effect**: losses priced from a severity the physical band would
  not allow; mispriced exposure, not a cash mint.
- **Exact fix**: derive bands from each event's catalog trigger and enforce by
  default; keep an explicit debug opt-out.
- **Positive regression**: default config, heat dome rolled in a non-July month
  -> refused, no active event, no loss.
- **Negative regression**: July 32 C x 5 days -> armed and settled once; a
  derecho below the provisional wind band -> refused.

## F-10-08 - Low - Declared extreme triggers remain unreachable and partially disclosed

- **Evidence class**: source-verified; committed-artifact `lat.md/weather.md`.
- **Where**: `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`
  (319-366), `#extremeTriggerBasis` (416), `#aspirationalExtremeIds` (433);
  `src/farmbench/tools/registry/events.ts` `get_extreme_outlook` (order 5.x,
  102-190).
- **Caller chain**: read-only tool -> declared trigger and live band.
- **Persisted before/after**: none.
- **Ledger/NAV effect**: none directly; an agent can over-estimate exposure.
- **Exact fix**: always publish the live band beside the declared trigger, or
  recalibrate the generator to reach it.
- **Positive regression**: `get_extreme_outlook` without the flag names which
  trigger is aspirational.
- **Negative regression**: with `includeDeclaredTrigger`, declared and live
  bands appear and never contradict.

## F-10-09 - Low - Compound campaigns never expire, replay annually, and drop steps past day 365

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule`
  (205) does not clamp `startDay + offsetDays` to 365;
  `src/farmbench/engine/events.ts` (874-915) matches `step.startDay === clock.day`
  and event ids include `yearIndex` (883); `runConfig.activeDisasterCampaign` is
  never cleared; the re-arm guard compares day-of-year only
  (`src/farmbench/tools/registry/events.ts` 309-336).
- **Caller chain**: `arm_disaster_campaign` -> retainer post -> campaign record
  -> yearly event replay.
- **Persisted before/after**: campaign persists across years; events accumulate
  per year.
- **Ledger/NAV effect**: one retainer, repeated hazard years; a late-start
  campaign silently loses its tail steps.
- **Exact fix**: reject or clamp a schedule whose last step exceeds day 365 at
  arm time; store `armedYearIndex` and match it so the campaign is one-shot (or
  explicitly renew it); clear at the year boundary.
- **Positive regression**: `arm_disaster_campaign { campaignId: 'wind_hail_flood_replant', startDay: 364 }`
  -> `VALIDATION_ERROR` (or a clamped schedule disclosed in data).
- **Negative regression**: `startDay: 100` -> steps fire once in year 0 and none
  in year 1; a new arm in year 1 is accepted.

## F-10-10 - Low - Season averaging dilutes short hail/flood events on mature stands

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/phenology.ts#seasonQualityIndex` (1027)
  averages each category over all daily records;
  `#dailyQualityProduct` (831); `src/farmbench/engine/yield.ts#hailDamageFactor`
  (435) applies only while the event is active.
- **Caller chain**: daily records -> season index -> `cumulativeQuality` ->
  test weight, biological yield and harvest value.
- **Persisted before/after**: one or two low daily records inside a long
  history.
- **Ledger/NAV effect**: a mature stand hit by a severe swath loses only a small
  fraction of season quality; only young stands die.
- **Exact fix**: weight daily records by GDD or stage (or integrate a
  multiplicative stress dose with a floor) so a catastrophic day is not
  averaged to near zero; publish the weight basis.
- **Positive regression**: two-day mature hail -> final physical index below the
  no-hail control by at least the published swath share.
- **Negative regression**: no hail -> identical index; equal integrated doses
  price comparably.

## F-10-11 - Low - Wind/derecho event magnitude does not reach crop lodging

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/yield.ts#lodgingPercentFromWeather` (406)
  reads daily wind/precip/crop/stage/N only; `src/farmbench/engine/agronomy.ts`
  (1759-1768) passes those; wind event severity is consumed only for
  structures/machines/incidents (`src/farmbench/engine/events.ts` 1180-1202).
- **Caller chain**: event record -> structure/machine damage; lodging -> separate
  daily-weather input.
- **Persisted before/after**: structure condition and machine condition change;
  crop lodging does not.
- **Ledger/NAV effect**: wind events understate crop loss; calm-day events show
  no lodging at all.
- **Exact fix**: include the active wind/derecho severity in the effective wind
  (e.g. `max(dailyWindMs, bandWindMs(severity))`) or remove crop claims from the
  event's affected systems and say it is structural-only.
- **Positive regression**: armed wind event on a calm day -> lodging > 0 for a
  tall mature stand.
- **Negative regression**: no wind event -> unchanged lodging; low vs high
  severity is monotonic.

## F-10-12 - Low - Heat dome has no staged watch/warning and the event list is never pruned

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/events.ts#stagedEventNotices` (301) skips
  `heat_dome` and `theft` (310); `state.events` is appended forever (1033);
  `#activeHazardCount` (1397) and `#compoundLossFactor` (1428) scan it every tick.
- **Caller chain**: events system -> notices / observation; event array -> hazard
  count, compound factor and snapshot size.
- **Persisted before/after**: event records accumulate; no pruning path.
- **Ledger/NAV effect**: none directly; scaling cost and no pre-event heat notice.
- **Exact fix**: derive a heat-dome watch from the armed year plus forecast hot
  streak and publish it like other events; prune resolved events after a bounded
  retention (or cap them with an invariant).
- **Positive regression**: armed dome year with a forecast 32 C streak -> a watch
  notice exists before onset.
- **Negative regression**: active events are never pruned; resolved events older
  than the retention are removed; ids stay unique.
