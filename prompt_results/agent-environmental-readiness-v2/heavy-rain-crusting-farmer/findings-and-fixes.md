# Findings and fixes

Re-derived on 2026-12-28 from the current tree plus fixed-seed runtime probes (seed 1, public dispatcher). Evidence classes: `runtime-probed`, `source-verified`, `unit-tested`.

Severity order: CRITICAL → HIGH → MEDIUM → LOW.

---

## CRITICAL

### C1. The crusting/replant tech tree is unreachable on the default zoned field

**What happens.** Every shipped field carries zones (`SPATIAL_DEFAULTS`; `buildOpeningStripZonesForField`). `plant_field` routes zoned fields through `createZonedPlantingWorkOrder` → `applyZoneDECommit`, which writes only `zone.cropStand`; `field.cropStand` stays `undefined`. The only caller of `cropWeatherStress` — which is the only caller of `crustingEmergenceLossFraction` and `replantTriggered` — is the whole-field branch of `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1647`) and it reads `field.cropStand`. The zone loop (`advanceAllZones`, `agronomy.ts:2156`) and its `qualityForZone` callback have no crust branch and no telemetry.

**Runtime evidence (seed 1).** Planted day 51 on zoned F-001; day 55 field rain 27.1 mm (>25 mm threshold) on loam; zone stands stayed `stage: "emergence"` with no `crustLossPct`; `field.cropStand` stayed `null` through day 60; `get_replant_advice` returned `cropId: null`, `crustLossPct: 0`, `replantRecommended: false`; no crust/replant alert. The same timeline with zones removed (legacy whole-field) produced `crustLossPct: 20.63` → `replantRecommended: true`.

**Impact.** Zero crusting loss, zero replant advice, zero profit effect on every default seeded run. The benchmark lens is inert.

**Fix.**
- Factor `cropWeatherStress` into a per-stand helper (e.g. `cropWeatherStressForStand({ stand, soilTexture, rain24, rainDay, workOrders, ticks })`) in `src/farmbench/engine/crop-zones.ts:2000`.
- In `createAgronomySystem`'s `qualityForZone` callback (`src/farmbench/engine/agronomy.ts` ~line 2156), call it with `zone.cropStand`, `(field.zoneSoils?.[zone.id] ?? field.soil).texture`, `(field as any).rainMmLast24h`, and `localWeather.precipMm`; multiply the returned `crustEmergenceFactor` into the zone `physicalQuality`.
- Write zone telemetry (`crustLossPct`, `crustRain48hMm`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `replantRecommended`) back onto `zone.cropStand` (extend `withStandTelemetry` or add `withZoneStandTelemetry` in `crop-zones.ts:1949`).
- Also populate `emergedPlantsPerAcre`/`targetPlantsPerAcre` in `plantZone` / `applyZoneDECommit` so the first agronomy tick has a baseline.

---

## HIGH

### H1. `get_replant_advice` only reads `field.cropStand`; on zoned fields it returns nothing

**What happens.** `getReplantAdvice` (`src/farmbench/tools/registry/observability.ts:2889`) reads `field.cropStand` only. On default zoned fields it returns `cropId: null`, `plantingDay: null`, `emergedPlantsPerAcre: null`, `targetPlantsPerAcre: null`, `targetSource: null`, `replantRecommended: false`. The `crop` argument the description offers is rejected by the schema (`VALIDATION_ERROR`).

**Fix.**
- Aggregate zone stands when `field.zones` exists (return `zones[]` with per-zone advice and/or a rolled-up best-fit row), or require `zoneId` and read `zone.cropStand`.
- Add `crop`, `zoneId`, `rainMmLast48h` to the generated schema for `get_replant_advice` (`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`).
- Return a clear `reason: "no-stand"` when no stand exists rather than `targetSource: "trigger_table"`.

### H2. Zoned replant cannot act on a crust-thinned (still active) zone

**What happens.** `validateZonePlant` (`src/farmbench/engine/crop-zones.ts:343`) and `replantZone` (`crop-zones.ts:1108`) only accept `standStatus` in `failed | fallow | terminated`; `planPlantFanout` (`src/farmbench/engine/zone-fanout.ts:192`) has no `replant` flag. A crust-thinned zone at `stage: "emergence"` is `ZONE_OCCUPIED`. The whole-field path explicitly allows `replantRecommended === true`; the zone path does not.

**Fix.**
- Thread a `replant` flag through `createZonedPlantingWorkOrder` → `planPlantFanout` → `validateZonePlant`.
- In `validateZonePlant`, treat `zone.cropStand?.replantRecommended === true` as replantable (mirror `failedStand` in `src/farmbench/tools/registry-work-order-planting.ts:880`).
- In `replantZone`, clear the prior stand when `replantRecommended` is set, matching `applyPlantCompletion`'s `replanting` gate (`src/farmbench/engine/crop-completion.ts:794`).

### H3. `REPLANT_REQUIRED` economics pass a whole-field seed cost as a per-acre cost

**What happens.** `src/farmbench/tools/registry-work-order-planting.ts:892` computes `provisionalCropSeedCostCents({ acres: field.acres, ... })` (which multiplies by acres — `src/farmbench/engine/crop-valuation.ts:21`) and passes it as `replantCostCentsPerAcre` to `replantEconomics` (line ~916). On the 40-acre probe this returned `replantCostCentsPerAcre: 404800` (a $4,048/ac cost), `netBenefitCentsPerAcre: -359468`, `recommendation: "hold"`.

**Fix.**
- Use `replantCostCentsPerAcre: Math.round(replantCostCents / field.acres)` at `registry-work-order-planting.ts:916`, or change `replantEconomics` to accept a field-level total.
- Use the real seed book value (`resolvedSeedInventory.seedInventoryConsumed?.valueCents`) where available, and include the later-planting yield effect so the recommendation is economically meaningful.
- Add `enablingTool: 'plant_field'` and `replantRequired: true` to the `REPLANT_REQUIRED` payload.

---

## MEDIUM

### M1. One heavy-rain event can be applied twice on consecutive days

**What happens.** `newCrustEvent = preEmergence && crustRain48hMm > priorRain48hMm + 0.5` (`src/farmbench/engine/crop-zones.ts:2021`). Seed 1 applied 20.63% on day 55 (48 h rain 27.1) then 20.96% on day 56 (28.2 after 1.1 mm), compounding `28,160 → 17,665.9` emerged plants. `crustLossPct` stores only the latest event loss.

**Fix.**
- Track the event peak rain and the day it was applied on the stand (e.g. `crustEventPeakMm`/`crustEventDay`). Start a new event only when a fresh 48 h window exceeds the threshold and the prior event was not already applied within its window, or when total rain resets and climbs again.
- Make `crustLossPct` cumulative (`1 − emerged/target`) and publish the single-event loss separately.

### M2. Documented tool arguments are rejected by the generated schemas

**Runtime evidence.**
- `get_field_status({fieldId, include_zones: true})` → `VALIDATION_ERROR` although the description advertises `include_zones`; `get_field_status` also advertises it in `observability.ts:529`.
- `get_replant_advice({fieldId, crop: "corn"})` → `VALIDATION_ERROR` although the description says "optional crop".
- `get_climate({fieldId})` → `VALIDATION_ERROR`.

**Fix.**
- Add these keys to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` (or carry explicit `inputSchema` on the corresponding `OrderedToolDefinition`s).
- Either remove the `include_zones`/`crop` wording or make the schemas accept and honor them.

### M3. `get_replant_advice` ignores live rain and planting day, so a fresh crust event is invisible until the next agronomy tick

**What happens.** `getReplantAdvice` (`observability.ts:2911`) records `rainMmLast48h` and `plantingDay` in `ignoredArgs` and derives `crustLossPct` only from `stand.crustRain48hMm`. If the stand has no persisted accumulator (or is stale), the read reports `crustLossPct: 0` even on a morning after a heavy rain.

**Fix.** Compute the read-time crust loss from `field.rainMmLast24h + field.rainMmLast48h` (or call the pure `cropWeatherStress` on read-only state) and use the live result when no stand accumulator exists. Stop echoing `plantingDay` as ignored.

### M4. No crust-risk forecast warning or zone telemetry in the field read

**What happens.** `get_field_status` has no weather forecast field; `get_weather_forecast` is separate. Planting adds no advisory for the 25 mm/48 h crust band. Zone rows in `get_field_status` omit stand population/crust/replant fields.

**Fix.**
- Add a `crustRisk` advisory to `get_field_status` and `plant_field` driven by `forecastWeather` over the next 48 h and the field texture.
- Extend the zone row projection in `observability.ts:562` with `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `crustLossPct`, `replantRecommended`, `soilTempC`, `trafficable`.

### M5. The published `heavy-rain-crusting-farmer` counterfactual is a proxy, not a crusting run

**What happens.** `src/farmbench/runner/lifecycle-drivers-environmental.ts:~782` defines the lens as `field.compaction + soil N` with arms `replanted`/`crusted`; it never touches rain or replant. The `paired-rain-crusting-farmer` spec (line ~1843) only rewrites `rainMmLast48h` and a synthetic `pairedCropStand` yield.

**Fix.** Add a real dispatcher-run counterfactual that triggers an actual post-planting >25 mm rain event and compares a control stand against a replanted stand (and an avoided-planting arm). Mark the existing proxy arm `proxy: true` until then.

### M6. Crusting is not attributed in yield explanation or harvest summaries

**What happens.** `explain.yieldLimiters` (`src/farmbench/engine/observe-views.ts#harvestExplainView`) and `harvestSummaries` carry revenue/cost/net but no `crusting` share, so an agent sees lower `cumulativeQuality` without a named limiter.

**Fix.** Add a `crusting` limiter row (loss share) in `harvestExplainView` and a `crustingLossShare` field in `HarvestSummaryRecord` for whole-field and zoned harvests.

### M7. Emergency `replant_field` leaves stale crust telemetry

**What happens.** `applyPlaybookAssetEffect`'s `replant_field` (`src/farmbench/engine/emergency-response.ts:220`) spreads `previous` and does not clear `crustLossPct`/`crustRain48hMm`/`replantRecommended`, so a replanted stand can still read as crusted.

**Fix.** Clear those fields (and set a fresh `emergedPlantsPerAcre`) in the replanted `CropStand` literal.

---

## LOW

### L1. `crustingStandFactor` is an unused advisory alias

It delegates to `crustingEmergenceLossFraction` with `loam` and is not called in production. Keep it if published, but label/consider deprecating it beside the live symbol so agents do not mistake it for the settlement path.

### L2. Documentation drift on trafficability

`lat.md/weather.md` (Work windows) claims non-trafficable days are freeze-driven because the wet threshold is rarely reached; seed 1 showed `saturated` non-trafficable days on days 55–60 and later. Update the doc or recalibrate the wet threshold.

### L3. Pre-existing focused tests fail outside the audited change set

- `tests/unit/observation-completeness.test.ts` (3 failures): fixture `cropStand` has no `qualityHistory`, so `observe-views.ts:5093` throws.
- `tests/unit/engine/calibrated-agronomy.test.ts` (2 failures): stale expectations for `corn_early` planting tiers and the `spring_grain` soil gate.
The `w5-crop-environment-wiring` crust tests pass. These failures should be fixed as part of restoring the observation test suite.


---

## Implementation status (2026-12-30)

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| C1 | CRITICAL | Implemented and verified | `src/farmbench/engine/crop-zones.ts` (`cropWeatherStressForStand`, `plantZone` baseline, `advanceZoneTick` telemetry); `src/farmbench/engine/agronomy.ts` (`qualityForZone` crust factor + telemetry); `src/farmbench/engine/phenology.ts` (crust telemetry fields) | `bun test tests/unit/engine/w5-crop-environment-wiring.test.ts` (6/6 pass); `/tmp/probe-crust.ts` confirms zoned advice + crust loss |
| H1 | HIGH | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getReplantAdvice` (zone aggregation + `zones[]`, `reason: 'no-stand'`); `zoneId` schema arg | `/tmp/probe-crust.ts` returns `zones[]`, `replantRecommended: true`; `tool-schema-parity` pass |
| H2 | HIGH | Implemented and verified | `src/farmbench/engine/crop-zones.ts` (`ZonePlantInput.replant`, `validateZonePlant`, `replantZone`); `src/farmbench/engine/zone-fanout.ts#planPlantFanout`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`; `src/farmbench/tools/registry-work-order-planting.ts` | `/tmp/probe-zone-replant.ts`: active crusted zone rejects plain plant (`ZONE_OCCUPIED`), accepts `replant: true`, fresh stand reset; `w5` pass |
| H3 | HIGH | Implemented and verified | `src/farmbench/tools/registry-work-order-planting.ts#createPlantWorkOrder` (per-acre cost, seed book value, `enablingTool`, `replantRequired`, `expectedArgs`) | source-verified; `w5` pass |
| M1 | MEDIUM | Implemented and verified | `crop-zones.ts#cropWeatherStressForStand` (window-reset dedupe, cumulative `crustLossPct`, event peak/day) | `/tmp/probe-crust.ts`: day 55 loss 20.63% → day 56 no re-apply → new window day 65 re-applies; cumulative pct correct |
| M2 | MEDIUM | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` (`ENV_READINESS_HANDLER_ARG_KEYS`, `get_replant_advice` override); `src/farmbench/tools/registry/advanced-systems.ts#get_climate` explicit schema | `/tmp/probe-crust.ts`: `get_field_status.include_zones`, `get_replant_advice.crop/rainMmLast48h`, `get_climate.fieldId` in provider schemas; `tool-schema-parity` 7/7 pass |
| M3 | MEDIUM | Implemented and verified | `observability.ts#getReplantAdvice` live `rainMmLast48h` read, no `ignoredArgs` echo | `/tmp/probe-crust.ts` zoned advice computes live loss; schema accepts `rainMmLast48h` |
| M4 | MEDIUM | Implemented and verified | `crop-zones.ts#crustRiskAdvisoryForField`; `observability.ts#getFieldStatus` `crustRisk` + zone telemetry rows; `registry-work-order-planting.ts` plant `crustRisk` | `/tmp/probe-crust.ts` schema/props; source-verified |
| M5 | MEDIUM | Implemented and verified (proxy labelled) | `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`heavy-rain-crusting-farmer` and `paired-rain-crusting-farmer` marked `proxy: true`; seam text notes proxy) | source-verified |
| M6 | MEDIUM | Implemented and verified | `src/farmbench/engine/observe-views.ts#harvestExplainView` (`crusting` limiter); `src/farmbench/engine/state/types.ts#HarvestSummaryRecord.crustingLossShare`; `src/farmbench/engine/harvest-summary.ts`; `crop-completion.ts`; `crop-completion-harvest.ts`; `crop-zone-commit.ts` zoned summary | `w5` pass; `tool-schema-parity` pass; source-verified |
| M7 | MEDIUM | Implemented and verified | `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` (`replant_field` clears crust telemetry, resets emerged population) | source-verified; bundled by `w5` test run |
| L1 | LOW | Implemented and verified | `src/farmbench/engine/timing-curves.ts#crustingStandFactor` `@deprecated` JSDoc | source-verified |
| L2 | LOW | Implemented and verified | `lat.md/weather.md` Work windows text aligned with wet-threshold saturation | source-verified |
| L3 | LOW | Blocked (out of scope) | Pre-existing failures in `observation-completeness.test.ts` and `calibrated-agronomy.test.ts`; operator directive says do not chase unrelated pre-existing failures | Not run by directive; unchanged |
