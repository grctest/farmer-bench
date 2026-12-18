# Findings and fixes - heavy-rain crusting (re-audit)

Severity-ranked. Every finding is **source-verified** unless labelled otherwise
(`committed-artifact`, `historical`). **No runtime probe was run**: tests, the
check chain and 365-day season simulations are out of scope for this audit, so
no claim below rests on executed code.

Baseline: the earlier `findings-and-fixes.md` in this folder predates the stage
docs, so the baseline was reconstructed from both generations of documents as
21 numbered findings (C1, H1, H2, M1-M9, L1-L9) plus five unnumbered gaps that
appear only in stage prose (B1-B5). Every one is dispositioned below.

## Resolved since previous audit

- **Planting now accepts a crust-thinned stand for replant.** `plant_field`'s
  whole-field gate treats `replantRecommended === true` as a failed stand
  (`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`,
  lines 845-885) and `applyPlantCompletion` replaces the stand when
  `effectData.replant === true` and the old stand was failed or
  trigger-flagged (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion`,
  lines 794-804). *Source-verified.* The zoned path is not covered: it accepts
  only failed/fallow/terminated zones (`crop-zones.ts#replantZone`, 1054-1061).
- **Run-day vs January day-of-year conversion.** Both trigger call sites convert
  before comparing to the Jan-based deadline:
  `src/farmbench/engine/crop-zones.ts#cropWeatherStress` line 1896 and
  `src/farmbench/tools/registry/observability.ts#getReplantAdvice` line 2766 use
  `janDayOfYearFromRunDay(stand.plantingDay)`. *Source-verified.*
- **Texture is threaded into the live curve.** `cropWeatherStress` passes
  `field.soil.texture` (`crop-zones.ts` line 1871) instead of a hardcoded soil.
  *Source-verified.* This does not resolve M2: the affected-texture set still
  excludes silt loam.

## Disposition of baseline findings

Status legend: **Still present**, **Partially resolved**, **Resolved**.

| ID | Finding (short) | Status | Evidence in current source |
|---|---|---|---|
| C1 | Zone stands never receive crusting | **Still present** | `crop-zones.ts#advanceZoneTick` (686-843) has no crust input and `advanceAllZones` at `agronomy.ts:2124-2170` passes no `quality`; `cropWeatherStress` reads only `field.cropStand` (1857). Opening field always has two zones (`scenario.ts:729-750`, `run-config.ts:82-86`), and no tool removes zones (`define_management_zones` requires 1..6 zones, `field-zones.ts:31-34`). |
| H1 | Zone stand state unobservable; `get_replant_advice` ignores `zone_id`; `get_zone_detail` stage is field-only | **Still present** (claim corrected) | `getReplantAdvice` reads `field.cropStand` only and never reads/echoes `zone_id` (`observability.ts:2741-2810`); `getZoneDetail` returns `stage: field.cropStand?.stage ?? null` (`observability.ts:1344`); `getZoneAlerts` has no crust/stand alerts (`zone-observability.ts`, ZONE_COMPLETE/STRESS/PEN_HEALTH/WITHDRAWAL only). Correction: zone stand fields are not wholly unexposed - `get_crop_guide` returns `strips[].cropStand` from `zone.cropStand` (`observability.ts:1902-1920`) and `get_nav_breakdown` zone lines carry stage/GDD/quality in `cause` (`zone-observability.ts:190,231`). No emergence/crust/replant readout exists. |
| H2 | Zoned planting on an occupied field books all zones and leaks seed | **Still present** | `registry-work-order-planting.ts#createZonedPlantingWorkOrder` line 1975 `bookedIds = plantable.length > 0 ? plantable : scope.zoneIds`; seed is gated, consumed and posted at 2179-2231; the per-zone commit returns early for active stands (`crop-zone-commit.ts:786-793`) or throws `ZONE_OCCUPIED` on replant (`crop-zones.ts:1059-1061`). |
| M1 | `get_replant_advice` ignores fresh rain and persisted `crustLossPct` masks a new storm | **Still present** | `observability.ts:2753-2756` echoes caller `rainMmLast48h`; line 2769-2772 computes loss from `stand?.crustRain48hMm ?? 0`; line 2799-2800 prefers persisted `crustLossPct`. `field.rainMmLast48h` exists (`weather.ts:151-169`) but is not consulted. |
| M2 | Crusting texture-gated to loam/clay-loam; silt loam never crusts; no calibration band | **Still present** | `timing-curves.ts#CRUSTING_EMERGENCE.affectedSoils` = `['loam','clay_loam']` (440-447). `silt_loam` is a first-class texture (`soil.ts`). No `crust*` id in `validity/calibration.ts#CALIBRATION_BANDS`. |
| M3 | Trigger deadline evaluated against planting day, not decision day | **Still present** | `timing-curves.ts#replantTriggered` (559-576) compares `plantingDay <= deadlineDay`; both callers pass the stand's planting day (`crop-zones.ts:1896`, `observability.ts:2766`). Nothing in `get_replant_advice` publishes the threshold or deadline it evaluated. |
| M4 | `replantRecommended` is write-once/sticky | **Still present** | Only ever written `true` (`agronomy.ts:1972`, merged by `crop-zones.ts#withStandTelemetry` 1802-1814); never cleared on recovery, deadline or roll; advice prefers it over `trigger && feasible` (`observability.ts:2801-2802`); `plant_field` treats it as failed (847). |
| M5 | Roll recovery does not reach yield or population | **Still present** | `crop-operations.ts` roll (2166-2275) writes `emergedPlantsPerAcre`/`crustLossPct` and the only priced effect is `yieldPotentialPerAcre × 1.025 / 0.97` (2258-2263); `populationFactor` is untouched. |
| M6 | Thinning reaches quality only when a replant target exists; trigger table covers 8 crops | **Still present** | `crop-zones.ts:1873-1888` - `priorEmerged` is undefined unless `targetPlantsPerAcre` or `REPLANT_TRIGGERS[cropId]` exists, and then `crustEmergenceFactor` stays 1. `REPLANT_TRIGGERS` (484-542) has corn, soybean, oats, barley, pumpkin, canola, potato, sugar beet only. |
| M7 | Replant quote mixes per-field and per-acre cost; dead-stand quote can look healthy | **Still present** | `registry-work-order-planting.ts:857-881` passes `provisionalCropSeedCostCents({acres: field.acres,...})` (a field total, `crop-valuation.ts:21-37`) as `replantCostCentsPerAcre`; `replantAssumptionsFor` (634-656) falls back to `populationFactor` when emerged/target are absent. |
| M8 | Zoned path never forwards `targetPopulationPerAcre` and never echoes it | **Still present** | `planPlantFanout` supports it (`zone-fanout.ts:174-243`) and `plantZone` persists it (`crop-zones.ts:558-560`), but `createZonedPlantingWorkOrder` never reads it; `ignoredArgs` (2239-2247) only adds `populationFactor` and `forecastMinC`. Whole-field path does read it (1013-1059, 1409). |
| M9 | Committed lens evidence for this lens does not drive crust | **Still present** | `lifecycle-drivers-environmental.ts:775-782` maps `heavy-rain-crusting-farmer` to `fieldLens(... 'field.compaction + soil N', {compaction:0,...FERTILE}, {compaction:0.9,...DEPLETED})`. The committed artifact row is `deltaCents: 54392` (`docs/reference/scripted-year-baseline.json`), so the delta is fertility/compaction. The paired rain spec (`lifecycle-drivers-environmental.ts:481-527,1827-1835`) patches `field.rainMmLast48h`, which the crust path never reads, and has no row in the committed artifact. |
| L1 | 48 h accumulator phase-decayed when `rainMmLast24h` absent | **Partially resolved** | `rainMmLast48h` is now persisted and published (`weather.ts#nextFieldRainAccumulator` 151-169, `get_field_status` 657-658), but `cropWeatherStress` still uses `prior * 0.875 + dayRain / 4` (`crop-zones.ts:1859-1864`) and never reads `rainMmLast48h`. The under-count remains; only the data now exists. |
| L2 | Incident replant is field-agnostic and consumes any replant seed lot | **Still present** (one claim corrected) | `emergency-response.ts#applyPlaybookAssetEffect` (191-287) selects `state.fields.findIndex(field => field.cropStand?.stage === 'failed')` and decrements every `seed-replant-` lot (242-246). The incident carries only `eventId` (`IncidentState` 309-325), and `replantFieldWorkOrderAlias`/`applyReplantFieldCompletion` (`water-operations.ts:844-877`) have no production caller. Correction: the kg lot *can* be consumed when the caller names it explicitly - `input-market.ts#seedLotsForPlantOrder` line 1386 returns the named lot regardless of unit or product - see N5. |
| L3 | Replant keeps old target/emerged/crust fields and double-penalises | **Still present** | `emergency-response.ts:228-241` spreads the previous stand, keeps `targetPlantsPerAcre`, `emergedPlantsPerAcre`, `replantRecommended`, `crustLossPct`, `crustRain48hMm`, stale `predictedFloweringDay`/valuation, sets `cumulativeQuality = 0.85` and `populationFactor × 0.85` (0.7225 combined). |
| L4 | Flat replant seed quantity, no lot-existence check | **Still present** | `REPLANT_SEED_UNITS = 100` (`emergency-response.ts:168`), applied regardless of acres/crop (212, 244); the stand is reset even when no `seed-replant-` lot exists (242-246 maps nothing). |
| L5 | Crust loss not attributable in the harvest explain block | **Still present** | `observe-views.ts#harvestExplainView` (2970-3327) pushes `stand-quality` (3154) and other limiters, but no `crust` limiter, although `crustLossPct` is on the stand. |
| L6 | A second equal storm after a dry day is not a new event | **Still present** | `crop-zones.ts:1868-1869` compares the current 48 h total with the stored `stand.crustRain48hMm` plus 0.5 mm. Because the stored value is only rewritten when the total is above 0.01 mm (`agronomy.ts:1971`), a repeat storm of equal size never exceeds it. |
| L7 | Canola alert deadline (final planting, Jan 140) disagrees with trigger deadline (Jan 115) | **Still present** | `observe-alerts.ts#canolaCrustAlertDeadlineRunDay` (306-310) uses `finalPlantingDayForCrop('canola')` = 140 (`timing-curves.ts:966`); `REPLANT_TRIGGERS.canola.deadlineDay` = 115 (523). The alert publishes both (`replantDeadlineDay` 1538-1545) and tells the agent to replant before 140 (1528). |
| L8 | Generic `crop:crust` alert carries no deadline | **Still present** | `observe-alerts.ts:1305-1313` - medium alert with `enablingTool` only; the canola alert at 1514-1548 is the only one with `deadlineDay`. |
| L9 | Zoned replant feasibility enforced by an unregistered throw at completion | **Still present** | `crop-zones.ts#replantZone` throws `TypeError('NO_REPLANT_WINDOW...')` (1071-1073) and `ZONE_OCCUPIED` (1060); `crop-zone-commit.ts:996-1003` rethrows as a plain `Error`; `NO_REPLANT_WINDOW` is absent from `tools/tool-codes.ts` (grep: only `crop-zones.ts`). Whole-field replant has no feasibility gate either. |
| B1 | `crustLossPct` has two writers with different meanings | **Still present** | `agronomy.ts:1961-1963` writes the last event's loss (20-35); `crop-operations.ts#crustLossAccumulatorFor` (272-295) and `advanceCrustLossAccumulator` (317-371) read it as cumulative and add a flat 5 points per wet roll (`rainMm: 5`, 2204). |
| B2 | No trafficability reopen projection in orientation reads | **Still present** | `get_field_status` publishes `effectiveDrainageMmPerDay` (666-671) and `trafficabilityReason` (639) separately; no projected reopen day is derived. |
| B3 | Planting gate and crust risk are not joined | **Still present** | `plantingSeedbedAssessment`/`calibratedPlantingSoilTempGate` price temperature only (`crop-zones.ts:363-373`, `registry-work-order-planting.ts:1887-1913`); no planting warning reads `rainMmLast48h` or `crustingEmergenceLossFraction`. |
| B4 | No persisted per-stand crust history beyond last-loss stamps | **Still present** | Stand carries only `crustLossPct`, `crustRain48hMm`, `crustLossPosted`, `crustLastLoss*`, `crustLossCount` (`crop-operations.ts:254-270`). |
| B5 | Soil-temperature gate is advisory on both planting paths | **Still present** | Zoned path turns it into `cold_seedbed` warning (`crop-zones.ts:363-373`); whole-field uses `plantingSeedbedAssessment` and refuses only at zero predicted quality (`registry-work-order-planting.ts:1899-1913`). |

## Open findings (severity-ranked)

### Critical

#### C1. Zone stands never receive crusting, stand loss, replant triggers or crust alerts

- Evidence: `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (686-843) has
  no crust input; the agronomy call `advanceAllZones(...)` at
  `src/farmbench/engine/agronomy.ts:2124-2170` passes no `quality` object at
  all, so every zone quality channel is 1. `cropWeatherStress`
  (`crop-zones.ts:1848-1959`) reads only `field.cropStand`. Opening layout:
  `scenario.ts:729-750` always attaches two zones; `run-config.ts:82-86` pins
  zones on; `field-zones.ts:31-34` requires 1..6 zones, so no tool can remove
  them.
- Impact: in a default 365-day run the whole lens is cosmetic: no emergence
  loss, no `crustLossPct`, no replant trigger, no `crop:crust` alert, no
  crust-breaking roll recovery, and zone harvest settles a `cumulativeQuality`
  that never saw a crust hit.
- Fix: give `advanceZoneTick` the same weather-stress inputs as the field tick -
  accept `crustRain48hMm`/`crustLossFraction`/`replantRecommended` (or a
  `CropWeatherStress` slice), apply `crustEmergenceFactor` to the zone
  `physicalQuality`, thin `zone.cropStand.emergedPlantsPerAcre`, persist
  `crustLossPct`/`crustRain48hMm`/`replantRecommended` on the zone stand, and
  route zone `roll` commits through `crustLossAccumulatorFor`. Then extend
  `crop:crust`/`crop:replant` alerts and `get_replant_advice` to zone stands.

### High

#### H1. Zone stand state has no purpose-built observation; `get_replant_advice` ignores `zone_id`; `get_zone_detail` reports the field stage

- Evidence: `observability.ts#getReplantAdvice` (2741-2810) reads
  `field.cropStand` only, has no `zone_id` branch, and does not echo `zone_id`
  in `ignoredArgs` even though the committed tool reference
  (`docs/reference/tools/observe.json`) advertises it - a silent ignore against
  the policy in `tool-domains.md#Ignored argument policy`. `getZoneDetail`
  (1221-1388) returns `stage: field.cropStand?.stage ?? null` (1344), so every
  zone on the opening field reads `stage: null`. `getZoneAlerts` covers only
  pest/disease/spray. Some zone stand fields do leak incidentally:
  `get_crop_guide` strips carry the full `zone.cropStand` under a declared
  `{cropId}` type (`observability.ts:1902-1920`), and `get_nav_breakdown` zone
  lines embed stage/GDD/quality in `cause` (`zone-observability.ts:190,231`).
- Impact: an agent cannot see a zone's stand population, emergence, crust state
  or replant trigger; asking for zone advice silently returns whole-field data.
- Fix: add `zone_id` handling to `getReplantAdvice` (resolve `field.zones[]`
  stand, publish `zoneId`, threshold, deadline, texture applicability), return
  `zone.cropStand` fields from `getZoneDetail`, and add a zone stand row
  (population, emerged, target, stage, crust loss, replant flag) to
  `get_field_status` zone rows or `get_zone_alerts`. Echo `zone_id` as ignored
  until it is honoured.

#### H2. Zoned planting on an already-occupied field books every zone, posts seed, then commits nothing - or throws for replant

- Evidence: `registry-work-order-planting.ts:1975` falls back to
  `scope.zoneIds` when no zone is plantable; seed is gated, consumed and posted
  at 2179-2231; `crop-zone-commit.ts:786-793` returns early for active zone
  stands, while `replant: true` reaches `crop-zones.ts#replantZone` and throws
  `ZONE_OCCUPIED` (1059-1061), rethrown as a harness error
  (`crop-zone-commit.ts:996-1003`).
- Impact: paid seed and a booked order with no planting effect, or a harness
  error that can fail the attempt.
- Fix: when `plantable.length === 0`, refuse at booking with
  `FIELD_CROP_WORK_PENDING`/`ZONE_OCCUPIED` (enabling `get_zone_detail` or
  `plant_field replant:true`), and only include zones that passed
  `planPlantFanout`. For replant, require every booked zone to be
  failed/fallow/terminated before booking.

#### N1. Crust event detector has no since-planting baseline, so pre-plant rain and the storm that forced a replant are charged again to the fresh stand

- Evidence: `crop-zones.ts#cropWeatherStress` (1859-1872) derives the 48 h
  total from `field.rainMmLast24h + dayRainMm` and compares it with
  `stand.crustRain48hMm ?? 0`; it never checks `stand.plantingDay`. A fresh
  stand from `phenology.ts#createCropStand` (464-503) carries no crust
  baseline, and `crop-completion.ts#applyPlantCompletion` (1117-1138) creates a
  fresh stand on replant. `field.rainMmLast24h` is yesterday's total
  (`weather.ts:151-169`), so a storm on the planting day or the day before is
  still inside the window.
- Impact: planting (or replanting) within 48 h of a 25 mm+ rain immediately
  applies a 20-35% emergence loss and a quality hit to the new stand, and can
  set `replantRecommended` again - the correct response (replant) is punished
  by a second crust charge from the same storm.
- Fix: persist a per-stand rain baseline at planting (e.g.
  `crustRainAtPlanting48hMm = field.rainMmLast24h + today's rain`) and measure
  loss from `max(0, current48h - baseline)`, or store a "rain since planting"
  accumulator on the stand. Clear `crustRain48hMm`/`crustLossPct` when a stand is
  replaced.

### Medium

#### M1. `get_replant_advice` ignores fresh rain and persisted `crustLossPct` masks a new storm

- Evidence: `observability.ts:2753-2756` echoes caller `rainMmLast48h`; loss is
  computed from `stand?.crustRain48hMm ?? 0` (2769-2772); persisted
  `crustLossPct` wins over the fresh recomputation (2799-2800).
- Impact: advice the morning after a storm can say there is no crust loss until
  the next agronomy pass.
- Fix: resolve rain from state - `Math.max(stand?.crustRain48hMm ?? 0,
  field.rainMmLast24h + weatherForStateRead(...).precipMm)` - and publish both
  the persisted and fresh loss (or the max) with their basis. Better: one shared
  `effectiveCrustRain48h(field, stand, weather)` helper used by
  `cropWeatherStress` and the tool.

#### M2. Crusting is texture-gated to loam/clay-loam, so silt loam never crusts, and no calibration band guards the curve

- Evidence: `timing-curves.ts#CRUSTING_EMERGENCE.affectedSoils` (440-447);
  `soil.ts` supports `silt_loam`; no crust id in
  `validity/calibration.ts#CALIBRATION_BANDS`.
- Impact: on a silt-loam parcel the whole tech tree is silently inert, and
  nothing in the observation says the mechanic does not apply.
- Fix: either add `silt_loam` (and register `CRUSTING_EMERGENCE` in
  `CALIBRATION_BANDS` with a tolerance and evidence row), or publish
  `crustingNotModelledForTexture` through `get_replant_advice`/`get_field_status`.

#### M3. Replant trigger deadline is evaluated against the planting day, not the decision day

- Evidence: `timing-curves.ts#replantTriggered` (559-576); callers
  `crop-zones.ts:1896`, `observability.ts:2766`. The advice publishes no
  threshold or deadline.
- Impact: a stand planted before the deadline triggers all season; one planted
  after never triggers. Oats' trigger deadline (130) is also after oats' final
  planting day (120, `timing-curves.ts:962`), so a late recommendation can void
  insurance.
- Fix: pass the current decision day (or the replant-window day) into
  `replantTriggered`, publish `thresholdPlantsPerAcre`, `deadlineDay`,
  `daysUntilDeadline` and `finalPlantingDay` in the advice, and reconcile each
  trigger deadline with `FINAL_PLANTING_DAYS`.

#### M4. `replantRecommended` is write-once

- Evidence: only written `true` (`agronomy.ts:1972`); no clearing site anywhere
  (grep: no `replantRecommended: false`); advice prefers it over the fresh
  trigger (`observability.ts:2801-2802`); `plant_field` treats it as failed
  (847); `crop:replant`/`crop:crust` alerts persist with it.
- Impact: a recovered stand keeps advising replant and blocks normal planting;
  `replantRecommended` can be true while `replantFeasible` is false.
- Fix: recompute and write the boolean every pass (true and false), clear it
  when population recovers, the deadline passes, a roll breaks the crust, or a
  new stand is planted; make the advice return the fresh verdict with the
  persisted one as `persistedReplantRecommended` for audit.

#### M5. Roll recovery does not reach yield or population

- Evidence: `crop-operations.ts` roll (2166-2275) writes
  `emergedPlantsPerAcre`/`crustLossPct`; the only settlement effect is
  `yieldPotentialPerAcre × 1.025/0.97` (2258-2263). `populationFactor` is never
  rewritten from `emergedPlantsPerAcre`.
- Impact: "recovery" is mostly telemetry; an agent cannot recover stand value by
  rolling.
- Fix: fold the recovered emerged share into the persisted population/quality
  product (or add a recovery credit to `yieldPotentialPerAcre` proportional to
  the survival regain), and clear the replant flag when the recovered stand
  clears the threshold.

#### M6. Thinning only reaches quality when a replant target exists; the trigger table covers 8 crops

- Evidence: `crop-zones.ts:1873-1888`; `REPLANT_TRIGGERS` (484-542) covers
  corn, soybean, oats, barley, pumpkin, canola, potato, sugar beet.
- Impact: corn_early, winter wheat, alfalfa, dry bean, sorghum, sunflower,
  flowers and cover crops get an alert and a telemetry number but no emergence
  or quality effect.
- Fix: derive a target from the catalog seed rate for every crop (not just the
  trigger table), or publish an explicit `crustNotModelledForCrop` reason and
  suppress the misleading alert.

#### M7. Replant quote mixes per-field and per-acre cost, and a dead stand can quote as healthy

- Evidence: `registry-work-order-planting.ts:857-881` passes the field total
  from `provisionalCropSeedCostCents` (`crop-valuation.ts:21-37`) as
  `replantCostCentsPerAcre`; `replantAssumptionsFor` (634-656) falls back to
  `populationFactor`.
- Impact: cost is inflated by acreage; a failed stand with `populationFactor`
  1 can quote ~100% survival and recommend `hold`.
- Fix: divide by `field.acres` (or compute a per-acre quote) before
  `replantEconomics`; when emerged/target are absent, treat a failed stand as
  zero surviving fraction instead of reading `populationFactor`.

#### M8. Zoned path never forwards `targetPopulationPerAcre` and never echoes it

- Evidence: `planPlantFanout` supports `targetPopulationPerAcre`
  (`zone-fanout.ts:174-243`) and `plantZone` persists it
  (`crop-zones.ts:558-560`), but `createZonedPlantingWorkOrder` never passes it;
  `ignoredArgs` (2239-2247) does not mention it.
- Impact: zone stands usually have no target population, so the thin-stand alert
  and crust trigger cannot use the stand's real target; canola's target stamp
  (`crop-completion.ts:1045-1050,1134-1138`) is lost on the zoned path.
- Fix: forward it to `planPlantFanout` (validated like the whole-field path), or
  echo it in `ignoredArgs` with a reason.

#### M9. Committed lens evidence for this lens does not drive crust

- Evidence: `lifecycle-drivers-environmental.ts:775-782` patches
  `field.compaction` plus soil N (FERTILE vs DEPLETED); the committed artifact
  row is `deltaCents: 54392`
  (`docs/reference/scripted-year-baseline.json`, lens
  `heavy-rain-crusting-farmer`). The paired rain spec
  (`lifecycle-drivers-environmental.ts:481-527,1827-1835`) patches
  `field.rainMmLast48h` (unread by the crust path) plus a stand-yield patch, and
  has no committed artifact row.
- Impact: the published lens evidence cannot prove a crust-response edge; it
  measures fertility/compaction.
- Fix: add a lens that patches only `field.rainMmLast48h` + a pre-emergence
  stand and asserts a negative NAV delta for the crusted arm, or relabel this
  lens by its real seam. Do not cite it as crust evidence.

#### B1. `crustLossPct` has two writers with different meanings

- Evidence: `agronomy.ts:1961-1963` writes the last event's loss;
  `crop-operations.ts:272-371` reads it as cumulative and adds a flat 5 points
  per wet roll (`rainMm: 5` at 2204).
- Impact: the roll under- or over-states cumulative loss, and a wet roll can
  manufacture a crust record where no rain crust existed.
- Fix: one cumulative field (e.g. `crustCumulativeLossPct`) owned by the
  accumulator, with the agronomy event loss added to it rather than
  overwriting; derive the roll's rain input from the actual 48 h total.

#### N2. A fit roll re-arms the crust detector and overwrites its own recovery

- Evidence: `crop-operations.ts#advanceCrustLossAccumulator` halves
  `rain48hMm` on `breaksCrust` (329-337) and writes it back to
  `stand.crustRain48hMm` (2237). The next `cropWeatherStress` compares the
  unchanged current 48 h total against that halved prior (`crop-zones.ts:1868-1872`),
  sees `current > prior + 0.5`, applies a fresh loss and overwrites
  `crustLossPct`. The wet-roll branch also charges `rainMm: 5` regardless of
  actual rain (2204).
- Impact: the paid mitigation can double the loss instead of recovering the
  stand; the recovery is not durable.
- Fix: keep a separate event high-water (or `lastCrustEventRain48hMm`) that a
  roll cannot lower; have the roll record a `crustBrokenTick` that suppresses
  new events from the same rain window; derive the roll's rain from measured
  state instead of a literal 5.

#### N5. An explicitly named seed lot bypasses seed unit and product matching

- Evidence: `input-market.ts#seedLotsForPlantOrder` (1379-1393) returns
  `lot.id === request.seedLotId` before any unit/product check. The incident's
  `order_seed` mints a 100-unit lot with `unit: 'kg'` and an arbitrary
  `productId: seed-<crop>` (`emergency-response.ts:197-217`).
- Impact: the 100 kg incident lot can satisfy a 100 lb/bu/seeds planting order for
  any crop named by `seedLotId` (e.g. canola at 850c/lb: 100 lb = 85,000c of seed
  for a 4,400c incident spend), and the consumed quantity is booked in the wrong
  unit.
- Fix: apply the same unit/product match to an explicitly named lot (reject
  with `VALIDATION_ERROR` naming the expected unit), and stamp the incident lot
  with the crop's real seed unit and a catalog-derived value.

#### N8. Zoned `roll` has no crust recovery or penalty, and no window gate

- Evidence: `zone-commit.ts#applyProportionalFieldEffect` `case 'roll'`
  (168-176) only cuts residue and stamps `lastRollYearIndex/Day`; the
  whole-field roll handler is skipped for zoned orders
  (`scheduler/index.ts:2588-2594`); the activation window gate reads
  `field.cropStand` only (`registry-work-order-activation.ts:233-263`), which is
  absent on zoned fields.
- Impact: an agent that pays for a post-sowing roll on the default field gets
  no crust benefit (and cannot be refused for a late window).
- Fix: move the crust accumulator into a shared helper called from both the
  whole-field handler and the zone `roll` commit (scaled by zone fraction), and
  gate zoned rolls on the zone stand's planting day.

### Low

#### L2. Incident replant is field-agnostic and consumes any replant seed lot

- Evidence: `emergency-response.ts:191-287` picks the first field with a failed
  stand and decrements every `seed-replant-` lot (242-246); `IncidentState`
  (309-325) carries no field id; `water-operations.ts:844-877` has no caller.
  The kg lot is consumable when named explicitly (see N5).
- Fix: bind the incident's target field id and the seed lot id into the
  incident record at open/order time, replant exactly that field with exactly
  that lot, and refuse when either is absent.

#### L3. Incident replant keeps the old target/emerged/crust state and double-penalises

- Evidence: `emergency-response.ts:228-241`.
- Fix: build the replant stand from `createCropStand` (catalog target, fresh
  quality history, recomputed flowering projection), stamp
  `replantedFromOrderId` and a recovery window, and do not pre-multiply
  `cumulativeQuality`.

#### L4. Flat replant seed quantity and no lot-existence check

- Evidence: `REPLANT_SEED_UNITS = 100` (168) applied regardless of acres/crop
  (212, 244); no check that a lot exists.
- Fix: derive units from booked acres × catalog seed rate in the crop's seed
  unit, and refuse with `PRECONDITION_FAILED` (enabling `order_seed`) when no
  matching lot exists.

#### L5. Crust loss not attributable in the harvest explain block

- Evidence: `observe-views.ts#harvestExplainView` (2970-3327) has no crust
  limiter.
- Fix: add a `crust` limiter sourced from `crustLossAccumulatorFor(stand)`
  (`crop-operations.ts:272`) with its own loss share, marked advisory if it is
  not a settlement term.

#### L6. A second equal storm after a dry day is not a new event

- Evidence: `crop-zones.ts:1868-1869`; the stored total is only rewritten above
  0.01 mm (`agronomy.ts:1971`).
- Fix: keep an event high-water and a since-planting rain accumulator instead of
  comparing against the last stored total.

#### L7. Canola alert deadline disagrees with the trigger deadline

- Evidence: `observe-alerts.ts#canolaCrustAlertDeadlineRunDay` (306-310) uses
  Jan 140; `REPLANT_TRIGGERS.canola.deadlineDay` is 115.
- Fix: drive the alert from `REPLANT_TRIGGERS.canola.deadlineDay` (converted),
  or explain explicitly why the alert window is longer.

#### L8. Generic `crop:crust` alert carries no deadline

- Evidence: `observe-alerts.ts:1305-1313`.
- Fix: attach `deadlineDay` from the crop's trigger deadline (converted) and a
  `replantFeasible` flag.

#### L9. Zoned replant feasibility is an unregistered throw at completion

- Evidence: `crop-zones.ts:1043-1083`; `crop-zone-commit.ts:996-1003`;
  `NO_REPLANT_WINDOW` absent from `tools/tool-codes.ts`.
- Fix: register the code as a domain rejection, validate at booking
  (`replantFeasibleForDay` per zone), and return a structured tool result
  instead of throwing inside commit.

#### B2. No trafficability reopen projection in orientation reads

- Evidence: `get_field_status` publishes reason and drainage separately
  (`observability.ts:639,666-671`).
- Fix: derive a projected reopen day from soil water, drainage coefficient and
  forecast ET/rain, labelled advisory.

#### B3. Planting gate and crust risk are not joined

- Evidence: no planting warning reads the 48 h rain or crust curve
  (`registry-work-order-planting.ts:1887-1913`).
- Fix: add a `crust_risk` warning to both planting paths using the same
  `crustingEmergenceLossFraction` call as the agronomy pass.

#### B4. No persisted per-stand crust history beyond last-loss stamps

- Evidence: `crop-operations.ts:254-270`.
- Fix: persist a bounded crust event log (day, rain, loss, recovered) on the stand for post-mortem reads.

#### B5. Soil-temperature gate is advisory on both planting paths

- Evidence: `crop-zones.ts:363-373` warns; the whole-field path refuses only at
  zero predicted quality (`registry-work-order-planting.ts:1899-1913`).
- Fix: if the gate is meant to bind, return `COLD_SEEDBED` with an explicit
  override argument; otherwise state the advisory policy in the tool result so
  the agent does not assume a refusal.

#### N3. The carryover plant-back gate can dead-end with an unusable enabling tool

- Evidence: `field-work.ts:321-360` computes elapsed days from the latest
  completed spray order; when none exists it uses 0 and refuses with
  `enablingTool: 'advance_one_day'`, which cannot create a spray record.
  `application-constraints.ts#carryoverPlantBackDays` (425-435) returns the
  required days.
- Impact: a field with persisted `herbicideCarryover > 0` but no retained spray
  order can never be planted, and the suggested tool does not help.
- Fix: fall back to the field's carryover stamp day (or treat a missing record
  as fully elapsed with a disclosure), and name a remedy that can actually
  clear the state.

#### N4. `open_incident` can create duplicate incident ids

- Evidence: `emergency-response.ts#openIncident` (364-412) derives the id from
  `uniform(seed,'events',clock.day,'incident:<kind>',0)` with no uniqueness
  check; `invariants-extra.ts#assertIncidentState` (2139-2153) rejects duplicate
  ids at the next validation. The tool (`registry/emergency-response.ts`) has no
  dedupe.
- Impact: opening the same incident kind twice in one day (or once manually
  after the event path opened one) corrupts the run at Night close.
- Fix: allocate the id from a persisted high-water sequence, or refuse a
  duplicate with `PRECONDITION_FAILED`.

#### N6. Oats' replant-trigger deadline is after its final planting day

- Evidence: `REPLANT_TRIGGERS.oats.deadlineDay` = 130 (500) vs
  `FINAL_PLANTING_DAYS.oats` = 120 (`NON_RMA_FINAL_PLANTING_DAYS`, 962).
- Impact: a trigger-flagged oats stand can be replanted after coverage is void.
- Fix: lower the trigger deadline to the final planting day (or earlier by the
  replant work window) and test the invariant for every crop with both dates.

#### N7. `crustingStandFactor` hardcodes the `loam` texture

- Evidence: `timing-curves.ts:236-248` calls
  `crustingEmergenceLossFraction(rainMmSincePlanting, 'loam')`.
- Impact: on silt loam the advisory reports a loss the live path never applies;
  on clay loam it understates nothing but still ignores the real texture.
- Fix: add a texture parameter (or have callers pass the field texture), or
  retire the alias into `crustingEmergenceLossFraction`.

#### N12. Incident replant helpers are dead production code

- Evidence: `water-operations.ts#applyReplantFieldCompletion` (844-859) and
  `#replantFieldWorkOrderAlias` (861-877) have no callers outside their own
  file (grep over `src/`), while `respondToIncident` calls
  `applyPlaybookAssetEffect` directly.
- Impact: two divergent replant implementations; a fix to one can miss the
  other.
- Fix: route the incident action through one helper (or delete the unused
  exports and keep `applyPlaybookAssetEffect`).

## Explicitly checked and working

- `crustingEmergenceLossFraction` is consumed by the live whole-field path
  (`crop-zones.ts:1871`) and the advice (`observability.ts:2769`) - not dead
  code, but it has no calibration band (M2).
- On the whole-field path the loss reaches `physicalQuality` →
  `dailyQuality` → `cumulativeQuality` → `biologicalYield` → harvest
  settlement (`agronomy.ts:1850-1853`, `crop-completion-harvest.ts:676-688`).
- `replantTriggered` is used by both `cropWeatherStress` and the advice, and
  both convert run day to Jan day-of-year.
- `plant_field` accepts a replant for a failed or trigger-flagged whole-field
  stand, and `applyPlantCompletion` replaces the stand.
- `isTrafficable`/`soilTrafficabilityReason` really gate field work
  (`soil.ts:466-476,684-686`; `registry-work-order-planting.ts:886-896,1840-1850`;
  `scheduler/index.ts:971-979`); `field.trafficable` is rewritten from live soil
  each agronomy tick (`agronomy.ts:1468-1472,1562`).
- The observation raises `crop:crust:<field>` at ≥10% loss and
  `crop:replant:<field>` with `get_replant_advice` as the enabling tool
  (`observe-alerts.ts:1296-1313`), and the canola alert adds a deadline
  (1514-1548) - for whole-field stands only.
- `dailyWeather` can generate crusting-intensity rain: wet days draw the
  calibrated Gamma amounts (`calibrated-weather.ts:201-247`, summer
  convective 0.65 × 18.2 mm, spring stratiform 0.88 × 9.5 mm), scaled by the
  monthly normal and capped at 150 mm (`weather.ts:428-457`).
- The opening field is `loam` (`scenario.ts:99`), so the affected-texture band
  is reachable on the opening field - if a whole-field stand ever existed there.
- `carryoverPlantBackDays` is live: it is consumed by `field-work.ts:321-360`.
