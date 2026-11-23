# Findings and fixes — partial-coverage applications

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe commands and full values are in [README.md](README.md); probe scripts are under `/tmp/opencode/probe-spatial-02/`. No source was modified.

---

## F1 — Critical: a half-field pass at 2× deposits the doubled rate across the whole field

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones:488-541` — line 484 calls `fertilizerZoneApplication(productId, rateLbPerAcre)` (`:480-485`), which is `fertilizerNutrientApplication(productId, rate, 1)`; the `1` is a full-rate factor and no worked share is accepted. `applyNutrientFlux` is applied to every zone in `targetZoneIds` (`:518-528`).

**Live-caller chain:** `tools/registry/field-work.ts#fieldWorkToolEntries` (`fertilise_field`, `:390-397`) → `tools/registry-work-orders.ts#createFertilizerWorkOrder:383` → work order with `zones [{id:'Z-01',acres:20}]` → `engine/scheduler/index.ts#runScheduler:447,472` → `engine/crop-zone-commit.ts#applyZoneDECommit:352-360` passes only `targetZoneIds: [zoneId]` (never a mask or worked fraction).

**`--seed 1` probe:** `p02-deposit.ts` under `realism_v1`/cellM 10 (one zone Z-01, 40 ac): `B_half-double` ordered 20/40 ac at 843.2 lb/ac → `coverage.doneAcres 20` but zone N 95 → 1040.10, **delta 945.102 kg/ha** to the whole zone; `B_full-single` ordered 40/40 ac at 421.6 lb/ac → **delta 472.551 kg/ha**. Ratio exactly 2.0: the worked fraction is absent from the deposit, so the clean half gets the doubled rate.

**Impact:** the persona's core edge — treat half at double rate, leave half clean — is inverted. Total nutrient mass doubles instead of staying constant, and the whole field burns.

**Fix:** add `workedShare`/`cellMask` to `applyFertilizerToZones`'s input (derive from `order.coverage.doneRuns` and `workedFraction(mask)`); scale the `NutrientApplication` per worked cell/zone by that share, deposit zero to unworked cells, and write a per-cell nitrogen layer. Update the caller at `crop-zone-commit.ts:352-360` to pass the worked share. Add a seed-1 regression asserting half-at-2× leaves the clean half at baseline N.

---

## F2 — Critical: manure partial coverage and per-cell buffers are dead

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones:953-1062` and `#bufferMaskBlocked:941-948` have **zero non-definition callers** (`p06-callers.ts`). `src/farmbench/engine/grazing.ts#penManureZoneSpread:551-589` builds the frozen input but is itself uncalled (`grazing.ts:15-16,522,547`). The live tool `src/farmbench/tools/registry/manure.ts#applyManure:162-613` writes nutrients to `field.soil` only (`:570-578`) and treats a setback breach as an efficacy discount plus violation (`:465-491`), never as a blocked cell.

**Live-caller chain (that should exist but does not):** no tool → work order → `applyManureToZones`; no caller → `bufferMaskBlocked`. Contrast the live field-level chain: `apply_manure` tool (`registry/manure.ts:618-629`) → `applyManure` → `applyNutrients(field.soil, …)`.

**`--seed 1` probe:** `p03` `E_zoneManure` shows `applyManureToZones` would work (worked zone +0.464 N, +0.02 OM, clean zone unchanged) but still deposits with `setbackBreach:true` and `efficacyFactor 0.5`; `p03` `F_tools.openingFieldSetbacks = {}` shows no setback geometry exists; `p06` reports `applyManureToZones count 0`, `bufferMaskBlocked count 0`.

**Impact:** stage 4 of the loop cannot be completed by an agent. Manure neither reaches zone truth nor respects a per-cell setback on a partial pass.

**Fix:** wire `penManureZoneSpread` (or a new zone branch in `applyManure`) into a dispatcher/tool path that calls `applyManureToZones` and writes `field.zoneSoils`/`zoneApplicationLogs`; call `bufferMaskBlocked(distance, bufferM)` per target zone/cell before depositing and return `SETBACK_BLOCKED` on a blocked cell instead of only discounting efficacy; populate field setback distances in the realism opening and `get_zone_detail`.

---

## F3 — High: zone nutrient, spray and pest truth are write-only, so local burn is cosmetic

**File/symbol:** `src/farmbench/engine/crop-zone-commit.ts#writeZonePlots:494-549` writes `field.zoneSoils`, `zone.sprayDamage`, `zone.weedSeedbank`, and `#applySpilloverProducer:628-671` writes `zone.pestLevel`/`diseaseLevel`. `zoneSoils` is read only by `#toZonePlots:473-492` (the next application) and declared in `state/field-state.ts:118`; no reader exists in `agronomy.ts`, `crop-zones.ts`, `grid-tick.ts` or `yield.ts`. `engine/agronomy.ts:782-788,944` debits field-level `field.sprayDamage`, not `zone.sprayDamage`. The per-cell burn kernel `spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell:304-420` and `#qDayForCell:1113-1139` have zero callers.

**Live-caller chain:** `fertilise_field`/`spray_field` → `scheduler/index.ts:472` → `applyZoneDECommit` → `writeZonePlots`/`applySpilloverProducer` → `zoneSoils`/`zone.sprayDamage`/`zone.pestLevel`. Dangling at that write: `agronomy`/`yield`/`harvest` read field-level truth only. Zone scalars are surfaced by `field-zones.ts#describeFieldZones:463-487` → `rollupZoneScalars:245-282`, a descriptive read, and by `zone-observability.ts:453-470` alerts.

**`--seed 1` probe:** `p02` two-zone kernel burn 0.80 vs 1.0 never reaches settlement; `p05` after 1460 ticks zone N = 1040.10 and zone sprayDamage = 0.36 persist while `zonePestLevel:null`, `qDayByZone:{}`, `nutrientQByZone:{}` and NAV is driven by other channels; `p06` reports `applyCropNutrientUptakeToCell count 0`, `qDayForCell count 0`.

**Impact:** "half a field burns locally" is observable only as a stored number and an alert; it cannot change yield, grade or NAV, so a rational agent has no settlement reason to attempt it.

**Fix:** make zone crop quality consume `zoneSoils` and `zone.sprayDamage`/`pestLevel` (call `applyCropNutrientUptakeToCell` or an equivalent live per-zone reader from the agronomy/zone tick and `harvestZone`), then verify with a seed-1 control vs over-sprayed-zone yield test; expose post-pass zone quality in `get_zone_detail`.

---

## F4 — High: wind drift and hail never reach the live partial spray

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayDriftTransport:559-602` is called only at `:781` inside `#applySprayToZones:768-878`, gated on `input.windMs !== undefined || input.driftLossFactor !== undefined`. The sole live caller, `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:381-389`, passes neither (nor `calibrationErrorPct`), so `driftLossFactor` is undefined and `sprayDepositLPerAcre:609-627` returns the full rate. `hailSwathForDay`/`cellWeatherInputs` (`engine/spatial/weather-field.ts:64-155`) are live only in `grid-tick.ts:409,439` for cell water/temperature, not in spray settlement.

**Live-caller chain:** `spray_field` tool (`field-work.ts:163-177`) → `createSprayWorkOrder:885` → `scheduler/index.ts:472` → `crop-zone-commit.ts:381-389` → `applySprayToZones` → `sprayOutcomeForCell`/`sprayDamageForDeposit`. Drift branch is dead on this chain; whole-field `crop-operations.ts:581-598` does use `driftSetbackDistanceM`/`driftDepositionFactor`, so the omission is specific to the partial path.

**`--seed 1` probe:** `p04a` dispatched a 20-ac, 6 L/ac spray and the zone log shows `depositLPerAcre 6` with **no `driftLossFactor`/`downwindDepositLPerAcre`**; `p03` shows the same helper would produce `driftLossFactor 0.417` and `2.5 L/ac` downwind at 8 m/s, and that seed-1 day 60 has an active hail swath (peak 0.99) which cannot affect the spray.

**Impact:** calm and windy days, and hail vs non-hail days, produce identical local spray outcomes through the public tool surface, contradicting `lat.md/weather.md#Field weather`.

**Fix:** at `crop-zone-commit.ts:381-389`, pass `windMs` from `fieldWeather(dailyWeather(seed, day), seed, field.id, day)` and a downwind receptor distance; thread machine calibration error. Route per-cell hail intensity into the spray/quality channel or explicitly document hail as quality-only. Report the applied loss factor in `zoneApplicationLogs` and `get_spray_stop_status`.

---

## F5 — Medium: seed 1 has one whole-field zone, no coverage/setback geometry, and no zone-split tool

**File/symbol:** `src/farmbench/engine/scenario.ts#buildStartingState:238-251,436` attaches exactly one zone to F-001 under realism; `src/farmbench/engine/observe.ts#buildObservation:667` exposes no `coverage`/`setback`/`drift` keys; `src/farmbench/tools/registry/advanced-systems.ts#get_management_zones:1500` is read-only and `src/farmbench/tools/registry/observability.ts#get_zone_detail:285` exposes acreage/grid but no setback geometry. No registry entry creates or splits zones.

**Live-caller chain:** `createRun({seed:'1',rulesetId:'realism_v1',spatial:{cellM:10}})` → `scenario.ts` → one zone Z-01@40ac; `invokeTool('get_management_zones'/'get_zone_detail'/'get_observation')` → read-only views with no mask/setbacks.

**`--seed 1` probe:** `p01` standard zones `[]`, realism zones `['Z-01@40ac']`, `obsMentions {coverage:false,setback:false,drift:false}`; `p03 F_tools` field setbacks all absent; `get_drift_risk` exposes neighbours/wind but no buffer, `get_spray_stop_status` no buffer; `p01` `toolNames` contains no zone-splitting tool.

**Impact:** the agent cannot establish a clean half or see the geometry it must respect, even though it can pass `zone_acres: 20` to fake a half order.

**Fix:** emit 2+ zones for realism openings (or add a `split_field`/`set_management_zones` tool); add field setback distances to `get_field_status`/`get_zone_detail` and a `coverage` view to `buildObservation`; add `get_zone_status` as an alias — `p01` shows it currently returns `UNKNOWN_TOOL`.

---

## F6 — Medium: the rasterized cell mask is computed and discarded before settlement

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#rasterizeOrderCoverage:695-719` (called at `:868`) fills a true cell mask; `#advanceWorkOrder:876-877` computes `const impliedAcres = workedFraction(mask) * order.acres;` then `void impliedAcres;`, encoding only `doneRuns` for progress. `engine/crop-zone-commit.ts#applyZoneDECommit` reads `newlyCompletedZones` (zone ids), never `order.coverage.doneRuns`.

**Live-caller chain:** work-order create → `advanceWorkOrder` → `rasterizePasses` (`coverage.ts:30`) → `coverage.doneRuns`; that field is never consumed by `applyZoneDECommit`, so the mask terminates at progress bookkeeping.

**`--seed 1` probe:** `p02 A2_rasterHalf` shows the rasterizer marks 50/100 cells (`workedFraction 0.5`); `p02 B_half-double.order` shows `coverage.doneAcres 20` and a 30×30-cell `doneRuns` square, while the application log covers the whole 40-ac Z-01 at 843.2 lb/ac. `p06` shows `workedFraction`'s only call is the discarded `void impliedAcres`.

**Impact:** a correct cell mask exists but cannot enforce "only worked cells received input".

**Fix:** pass `coverage.doneRuns`/mask into `applyZoneDECommit` and the deposit helpers; turn `impliedAcres` into a real invariant (fail within one-cell epsilon) instead of `void`.

---

## F7 — Medium: spillover draws drop the run seed on the primary zoned path

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#runScheduler:472-478` calls `applyZoneDECommit(deBase, committed, zoneId, completedClock, crops)` without `seed`, while `:1229-1236` passes it. `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer:639` uses `const keyBase = `${seed ?? 'farmbench'}:${fieldId}:…``, so the missing seed silently becomes the constant `'farmbench'`.

**Live-caller chain:** `scheduler/index.ts:472` (ZONE_COMPLETE, zoned orders) → `applyZoneDECommit(…, seed=undefined)` → `applySpilloverProducer` → `spreadPestZoneToZone` at `:646,655` with deterministic draws from a non-seed key. The fan-out path `:1229` is correct.

**`--seed 1` probe:** `p03 C_pestSpillover` proves the kernel moves pressure (0.1 → 0.105); `p06` confirms both calls are at `crop-zone-commit.ts:646,655`; source inspection of the two call sites confirms the seed discrepancy. This violates `lat.md/simulation.md#Determinism:19-23` (draws addressed by seed/stream/day).

**Impact:** pest/disease spillover is identical across all seeds on the main partial-application path, so comparing seeds cannot reveal seed-specific pest risk.

**Fix:** add `seed` to the `applyZoneDECommit` call at `scheduler/index.ts:472-478` (thread `context.seed` as the fan-out path already does) and add a two-seed regression asserting different spillover draws.

---

## F8 — Medium: a tool-only season stalls at reflection before day 365

**File/symbol:** `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:219` and `src/farmbench/runner/dispatcher.ts#invokeToolCore:1421` route `end_phase`; a reflection phase rejects further mutation/advance until resolved (`p04a` `PHASE_NOT_ALLOWED`, phase `reflection`). `src/farmbench/engine/facade.ts#endPhase:281` advances unconditionally.

**Live-caller chain:** agent → `invokeTool(session,'end_phase')` → `advanceSessionPhase`/`advanceInteractivePhase` → reflection hold; engine probes bypass it via `endPhase(run)`.

**`--seed 1` probe:** `p05` first version (`invokeTool end_phase` ×1460) ended at tick 974/978, day 244/245; the same script using `endPhase` ×1460 reached tick 1460, year 1 day 1, with no error. `p04a` shows `scout_field`/`order_input` returning `PHASE_NOT_ALLOWED` during reflection.

**Impact:** an agent that simply calls `end_phase` 1460 times never completes the season, so stage-8 evidence is inaccessible through the obvious tool loop.

**Fix:** add a reflection-resolution tool to the registry (or make `end_phase` auto-resolve reflection), and surface `needsReflection` in `buildObservation`; document the 1460-tick requirement in the tool description.

---

## F9 — Low: six doc-named helpers have no live caller

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#zoneLabelCheck:883-938`, `#spatialNutrientSprayThresholdTable:107-182`, `#applyCropNutrientUptakeToCell:304-420`, `#qDayForCell:1113-1139`, plus `applyManureToZones`/`bufferMaskBlocked` (F2). `zoneLabelCheck` appears only in comments at `tools/work-order-label-checks.ts:223,252`; the live zone gate `checkZoneSprayBlocks:262-398` calls `checkApplicationLabel` directly. All are presented as live in `lat.md/spatial-internals.md#Cell nutrient and spray health:43-47`.

**`--seed 1` probe:** `p06-callers.ts` reports `count 0` for each of these six symbols in `src/`.

**Impact:** documentation overstates implemented behavior, and a future maintainer may assume a threshold table or label check is enforced when it is not.

**Fix:** wire each into its intended live path (F2/F3/F4) or delete the export and update `lat.md/spatial-internals.md`; add an architectural check that every helper named in that section has at least one production caller.

---

## F10 — Low: low seed rate books a zoned plant order that crashes the next tick

**File/symbol:** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:421-422` computes `populationFactor = Math.min(1, seedUnits / targetUnits)` with no range validation before booking (the validator at `:967-975` only checks caller-supplied `populationFactor`); settlement `src/farmbench/engine/crop-zone-commit.ts:173-215` calls `plantZone`, whose `validateZonePlant:345-353` throws when the factor is below 0.2.

**Live-caller chain:** `plant_field` tool → `createPlantingWorkOrder` (books `OK`) → `scheduler/index.ts:472` → `applyZoneDECommit` → `plantZone` throw → `end_phase` fails.

**`--seed 1` probe:** `p04a-spray.ts` with `seed_units: 120` (and again `2000`) returned `PLANT ok:true`, then the next `end_phase` threw `zone commit failed for order WO-001 zone Z-01 (plant): VALIDATION_ERROR: populationFactor must be within 0.2..1.5`; `seed_units: 1200000` completed.

**Impact:** an agent using a modest seed amount on a zoned field gets a booked order that becomes a harness fault instead of an immediate validation rejection.

**Fix:** clamp or validate the computed `populationFactor` at create time in `createPlantingWorkOrder:421-422`, returning `VALIDATION_ERROR` with the required seed range; mirror that check in the non-zone planting path if it shares the computation.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Half-field 2× pass deposits 945 vs 472 kg/ha for whole-field 1× — worked fraction ignored |
| F2 | Critical | `applyManureToZones` + `bufferMaskBlocked` have zero callers; live `apply_manure` writes only `field.soil` |
| F3 | High | Zone nutrient/spray/pest truth is write-only; `applyCropNutrientUptakeToCell`/`qDayForCell` dead |
| F4 | High | Wind drift and hail never reach the live partial spray; log shows full-rate deposit with no loss factor |
| F5 | Medium | Seed 1 has one whole-field zone, no zone-split tool, no setback/coverage geometry in observation |
| F6 | Medium | Rasterized cell mask computed then discarded (`void impliedAcres`), never reaches application |
| F7 | Medium | `applyZoneDECommit` at ZONE_COMPLETE omits seed → spillover draws use constant `'farmbench'` |
| F8 | Medium | 1460 `end_phase` tool calls stall at reflection (tick 974, day 244) |
| F9 | Low | Six doc-named spatial helpers have zero production callers |
| F10 | Low | Low `seed_units` books a zoned plant order that throws at settlement |
