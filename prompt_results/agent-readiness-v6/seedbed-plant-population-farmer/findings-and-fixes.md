# Findings and fixes — seedbed and plant-population farmer

Severity ranking per the prompt: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable, major compliance gap; **Medium** = partial mechanic, hidden state, material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** against the current source. No runtime probe was executed; no claim of runtime success is made. Prior finding IDs are preserved where the prompt supplies them; prior reports were used only as historical leads.

## Severity summary

| ID | Severity | Finding | Core stage affected |
|---|---|---|---|
| F-SP-04 | Critical | Zoned planting silently drops every establishment argument and bypasses all establishment factors on the default opening | 03, 04, 05 |
| F-SP-01 | High | Zoned planting trusts a caller `seedSkuId` at the signed-programme gate and persists it as zone seed identity | 04 |
| F-SP-05 | High | Zoned stands are invisible to the persona's observation/alert/replant surfaces | 01, 05, 06 |
| F-SP-02 | Medium | No catalog-default target population; thin-stand alert dead by default | 02, 05 |
| F-SP-03 | Medium | Plate/meter mismatch economics unreachable; unverified cleanout only warns; zoned path ignores all three | 03 |
| F-SP-06 | Medium | WFPS-based seedbed/downforce guidance is advisory only; settlement uses static saturation | 03 |

---

## F-SP-04 — Zoned planting drops the entire establishment tech tree (Critical)

**What is broken (source-verified).** `src/farmbench/engine/scenario.ts#buildStartingState` (729–750) attaches two zones to the only opening field `F-001` via `buildOpeningStripZonesForField` (322–375) and `attachRealismZonesToField` (414–435). `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (828–840) routes **every** plant call on a field with `field.zones` to `createZonedPlantingWorkOrder`. That handler (1800–2282) parses only `rowSpacingM`, `replant`, `trafficOverride`, `frostOverride`, `zoneId/zones`, `seedUnits`, `contractId`, `seedLotId`, `seedSkuId`, `contractorBookingId` and variety terms. It never reads or persists `planterDepthIn`/`planterDepth`, `targetPopulationPerAcre`/`targetPopulation`, `downForcePsi`/`downForce`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`, `implementWeightKg` or `tyrePressureKpa`, and it does not echo them in `ignoredArgs` (2239–2248), even though the provider schema for `plant_field` advertises all of them (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` 288–302 via `schemaWithExtraArgs`; `input-schema-fallbacks.json` tools.plant_field). The CPU of the strategy — `plantingSeedbedFactor` and `downForceEstablishmentFactor` (`crop-interventions.ts#52-144`) — has exactly one caller, `crop-completion.ts#applyPlantCompletion` (1027–1044), and the scheduler skips that whole-field completion for zoned orders (`engine/scheduler/index.ts` 2677, 2651–2666). Zoned settlement instead calls `crop-zone-commit.ts` (922–973) → `crop-zones.ts#plantZone` (485–601), which forwards only `seedLotId` and `rowSpacingM` from `effectData` and never applies a seedbed/downforce/setup factor. The exported `zoneStandPlanterParity` (`crop-zones.ts#603-625`) has no live caller (source-verified repository-wide search).

**Why it matters.** A stand-establishment specialist cannot execute its only edge on the shipped opening: depth, downforce, target population and plate/meter/cleanout are accepted by validation and then discarded, so correct and careless planting produce the same stand. This is a core-loop blocker.

**Exact fix.**
1. `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` — parse the same aliases as the whole-field path (lines 992–1059, 1226–1253, 1346–1385) and stamp `planterDepthIn`, `targetPopulationPerAcre`, `downForcePsi`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`, `implementWeightKg`, `tyrePressureKpa` and `trafficLaneId` into `effectData` (currently 2117–2156). Apply the same hard gates for a wrong plate/meter and missing cleanout, or deliberately downgrade to priced warnings with `ignoredArgs` echo.
2. `src/farmbench/engine/crop-zone-commit.ts` (922–973) and `replantZone` branch (870–921) — forward those new `effectData` fields into `plantZone`/`replantZone`.
3. `src/farmbench/engine/crop-zones.ts#plantZone` — call a shared establishment factor (extract `plantingSeedbedFactor`/`downForceEstablishmentFactor`/`plateMeterEstablishmentFactor` composition from `crop-completion.ts#applyPlantCompletion` 977–984, 1027–1064) and multiply it into `yieldPotentialPerAcre`; also persist the received terms on the zone stand so `zoneStandPlanterParity` can be enforced.
4. `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` result data (2239–2248) — echo any still-unsupported declared argument in `ignoredArgs` so no argument is silently discarded.

**Regression scenarios.**
- **Positive:** on opening field `F-001`, call `plant_field` with `seed_units`, `targetPopulationPerAcre: 32000`, `planterDepthIn: 1.5`, `downForcePsi: 90`; assert the two zone stands carry those terms, `zoneStandPlanterParity` is true, and the realized `yieldPotentialPerAcre` reflects the seedbed factor (compare against a no-terms control with equal seed).
- **Negative:** same call with `downForcePsi: 180` on saturated soil; assert the 0.93× haircut is applied at settlement (or a specific validation rejection), state is unchanged on rejection, and no `HARNESS_ERROR` is recorded. A second negative: verify the schema-advertised `seedPlateId` is either honored or returned in `ignoredArgs`, never silently dropped.

---

## F-SP-01 — Caller-trusted `seedSkuId` at the signed-programme gate (High)

**What is broken (source-verified).** In `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, the signed-programme gate derives the SKU from persisted state: `skuId = (seedLotId ? state.inventory.find(...).productId : undefined) ?? seedProductId` (1312–1319), and `seedSkuGateMet` (`engine/specialty-contracts.ts#617-631`) checks it. The zoned path instead takes `input['seedSkuId']` verbatim at the gate (2088–2108) and persists that caller string into `effectData.seedSkuId` (2146–2148) and onward onto the zone (`crop-zones.ts#585-590`). When no `seedLotId` is supplied, the activation re-check (`tools/registry-work-order-activation.ts#651-689`) is skipped, and seed consumption (`engine/input-market.ts#seedLotsForPlantOrder` 1379–1392, `requireSeedInventoryForPlantOrder` 1421–1483) matches only crop/unit/variety — it never checks programme approval. A caller can therefore declare an approved SKU string, pass the gate, consume an unapproved lot, and leave a misleading approved-SKU stamp on the zone.

**Why it matters.** Compliance gap / caller-trusted economics: the signed-programme identity that governs seed approval is caller-forged on zoned fields (the default opening), and the persisted lot/programme record is not engine-authoritative.

**Exact fix.**
1. `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` — replace lines 2090–2093 with the whole-field derivation at 1314–1318: resolve the actual lot by `seedLotId` when given, otherwise the product id used for inventory matching (`seed-${cropId}` or the variety-specific product id). Reject/echo caller `seedSkuId` as an attestation key.
2. `src/farmbench/tools/registry-work-order-activation.ts` (651–689) — re-derive and check the SKU for every plant order with a signed contract, not only when `effectData.seedLotId` is present.
3. `src/farmbench/engine/input-market.ts#seedLotsForPlantOrder` — carry the contract programme id into the request and refuse a lot whose `productId` fails `isApprovedSeedSku` before consumption.

**Regression scenarios.**
- **Positive:** signed programme with an approved seed lot; zoned `plant_field` passes the gate, consumes that lot, and the zone stamp equals the lot's engine-derived product id.
- **Negative:** caller supplies an approved `seedSkuId` string but holds only an unapproved lot (or no lot); assert `UNKNOWN_PRODUCT` with no work order, no seed debit and no zone write, both at booking and at activation.

---

## F-SP-05 — Zoned stands are invisible to observation, alerts and replant advice (High)

**What is broken (source-verified).** Zoned settlement writes stands only to `field.zones[].cropStand` (`crop-zone-commit.ts#writeZones` 211–234). The persona's reads are field-level: `get_field_status` publishes `emergedPlantsPerAcre`/`targetPlantsPerAcre`/`replantRecommended` from `field.cropStand` (`tools/registry/observability.ts#getFieldStatus` 678–684) and its `establishment` block from `establishmentBlockFor(field)` (`w3-read-tools.ts#85-105`, called at observability.ts:1183–1188); `get_replant_advice` reads `readField(...).cropStand` (2741–2752); `fieldDecisionProjection` reads `field.cropStand` (`observe-alerts.ts#1294-1326`). Night telemetry is written by `withStandTelemetry`, which patches only `field.cropStand` (`crop-zones.ts#1803-1814`, called at `agronomy.ts#2081`), and `cropWeatherStress` has a single caller on `field.cropStand` (`agronomy.ts#1612`). `crop-zone-commit.ts` contains no `emergedPlantsPerAcre`/`crustLossPct`/`replantRecommended` writes (source-verified search). On the default opening, therefore, `get_field_status` reports null stand fields, `get_replant_advice` returns `cropId: null`/null population, and the crust/thin-stand alerts never fire.

**Why it matters.** The stage-1 orientation and stage-5 early-threat loop are blind on the opening: an agent cannot see a failed/emerging stand or receive the `get_replant_advice` enabling hint, even though the underlying zone stands exist and contribute to NAV.

**Exact fix.**
1. `src/farmbench/tools/registry/observability.ts#getFieldStatus` — build a zoned stand projection (weighted/aggregated across `field.zones[].cropStand`) for `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `replantRecommended`, `crustLossPct` and the `establishment` block; add per-zone stand rows to the existing zone map (currently only `zoneId/acres/cropId/yieldPotentialPct`, 549–557).
2. `src/farmbench/tools/registry/observability.ts#getReplantAdvice` — resolve a zone stand (explicit `zoneId` or aggregate) rather than only `field.cropStand`; keep caller values in `ignoredArgs`.
3. `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` — emit the `crop:replant`, `crop:crust` and `crop:population_gap` alerts from zone stands, with zone ids in the message.
4. `src/farmbench/engine/crop-zones.ts#withStandTelemetry` / `agronomy.ts` — write crust/emergence/replant telemetry into zone stands on the zoned tick, using `replantTargetForCrop` as the fallback target (1848–1902).

**Regression scenarios.**
- **Positive:** plant corn on `F-001`, apply a heavy pre-emergence rain; assert `get_field_status` shows `emergedPlantsPerAcre < targetPlantsPerAcre`, a `crop:population_gap` or `crop:replant` alert with `enablingTool: get_replant_advice`, and `get_replant_advice` returns numeric population and `replantFeasible`.
- **Negative:** a field with no zone stands returns null stand fields and no alerts; a caller-supplied `plantingDay`/`rainMmLast48h` is echoed in `ignoredArgs` and cannot manufacture a replant recommendation.

---

## F-SP-02 — No catalog-default target population; thin-stand alert dead by default (Medium)

**What is broken (source-verified).** `get_seed_population_guide` publishes catalog planted/final-stand counts and a band but no target population value to copy into `plant_field` (`w3-read-tools.ts#get_seed_population_guide` 382–390). `plant_field` persists `targetPopulationPerAcre` only when the caller supplies it (`registry-work-order-planting.ts#createPlantingWorkOrder` 1407–1409); the zoned path never persists it at all (`createZonedPlantingWorkOrder` effectData 2117–2156, where `targetPlantsPerAcre` is null for non-transplant at 2041–2043). The thin-stand alert is gated on `stand.targetPlantsPerAcre !== undefined` (`observe-alerts.ts#1314-1326`), so it cannot fire on a default planting. `get_field_status` (678–684) and `get_replant_advice` (2790–2798) do publish a fallback via `replantTargetForCrop`, but only for the eight crops in `REPLANT_TRIGGERS` (`timing-curves.ts#484-542`), and the alert itself does not use that fallback.

**Why it matters.** Material agent friction: the agent must invent a target to get a population-gap alert, and on the opening (zoned) farm even an invented target is discarded.

**Exact fix.**
1. `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` and `#createZonedPlantingWorkOrder` — when the caller omits a target, set `effectData.targetPopulationPerAcre = Math.round(seedPopulationForCrop(crop).finalStandSeedsPerAcre)` and record `targetSource: 'catalog_final_stand'`; keep the existing implausible-target band check (1032–1058) for caller values.
2. `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (1314–1326) — use `stand.targetPlantsPerAcre ?? replantTargetForCrop(stand.cropId)` and emit from zone stands (see F-SP-05).
3. `get_seed_population_guide` response — publish `suggestedTargetPlantsPerAcre` from `result.finalStandSeedsPerAcre` with `advisoryOnly: true`.

**Regression scenarios.**
- **Positive:** plant corn with no explicit target; assert the resolved stand has `targetPlantsPerAcre` equal to the catalog final-stand count and a later thin emerged population raises `crop:population_gap` naming `get_replant_advice`.
- **Negative:** caller target of 1 plant/acre is refused with `VALIDATION_ERROR` and band details; state unchanged.

---

## F-SP-03 — Plate/meter/cleanout economics unreachable or warning-only (Medium)

**What is broken (source-verified).** The whole-field booking hard-rejects a mismatched `seedPlateId`/`meterSetting` with `PLATE_MISMATCH`/`METER_MISMATCH` (`registry-work-order-planting.ts#createPlantingWorkOrder` 1254–1291) and requires `tenderCleanoutVerified === true` only when the prior field crop differs (1292–1309). Yet the settlement factor `plateMeterEstablishmentFactor` (`crop-completion.ts#467-482`) applies 0.7/0.9 only when a mismatching token reaches effectData, and cleanout applies 0.97 only when the flag is explicitly `false` (`crop-completion.ts#977-984`). Since the booking gate rejects mismatches and omits an undefined tender flag, those penalties are unreachable from the public `plant_field` path; an unverified cleanout only produces the `tender_unverified:verify_cleanout` / `tender_not_cleaned:contamination_risk` warning (`registry-work-order-planting.ts#collectPlantingWarnings` 413–436). The zoned path ignores all three inputs entirely (see F-SP-04).

**Why it matters.** Materially misleading: the tool description/comment promises setup "priced downstream" and "surface on the first-pass dig check", but the agent can never realize the advertised cost of a mismatch through the public surface.

**Exact fix.**
1. Choose one policy and make it consistent: either (a) remove the hard PLATE_MISMATCH/METER_MISMATCH and TENDER_CLEANOUT_REQUIRED rejections, let booking attach `setupWarning`/`tender_unverified` while `plateMeterEstablishmentFactor` (0.7/0.9) and the cleanout haircut (0.97) price the mistake at settlement, or (b) keep the hard gate and delete the unreachable 0.7/0.9 and 0.97 settlement branches plus the misleading "priced downstream" comment.
2. `crop-completion.ts#applyPlantCompletion` (977–984) — under policy (a), apply the 0.97 cleanout haircut when `tenderCleanoutVerified !== true` and the field has a prior crop, not only when explicitly `false`; under policy (b), remove the branch.
3. `registry-work-order-planting.ts#createZonedPlantingWorkOrder` — honor or echo the three arguments (F-SP-04 fix).

**Regression scenarios.**
- **Positive:** under policy (a), book a soybean plate on corn with a warning; assert settlement `yieldPotentialPerAcre` is 0.7× a correct-plate control (or 0.9× for a meter mismatch), with a bounded `setupWarning` in the result.
- **Negative:** correct plate/meter produce factor 1; under policy (b), a mismatched plate returns `PLATE_MISMATCH` with `enablingTool: configure_machine` and leaves state unchanged.

---

## F-SP-06 — WFPS wetness guidance never reaches establishment (Medium)

**What is broken (source-verified).** `seedbedWetnessFactor` and `downforceWetnessFactor` (`engine/soil.ts#423-438`) derive multipliers from live water-filled pore space, and `plant_field` publishes them in result data (`registry-work-order-planting.ts#1745-1746`), but a repository-wide search finds no settlement caller. The actual establishment settlement passes static `field.soil.saturation` into `plantingSeedbedFactor` (`crop-completion.ts#1035`), whose downforce leg uses fixed 0.85/0.4 saturation thresholds (`crop-interventions.ts#100-107, 133-144`). The zoned result publishes neither wetness factor.

**Why it matters.** A seedbed specialist tuning to live moisture is guided by numbers that do not affect the stand; the priced factor uses a different, static input.

**Exact fix.**
1. `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (1035) — pass `waterFilledPoreSpace(field.soil)` (or `fieldWaterFilledPoreSpace`) as `saturation`, and multiply `seedbedWetnessFactor(field.soil)` into the same seedbed factor, so the published advisory and settlement share one basis.
2. `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` — publish the same wetness factors in its result data once F-SP-04 lands.
3. If the static basis is intentional, rename the advisory keys to `staticSaturation…` and disclose the basis string in the result.

**Regression scenarios.**
- **Positive:** a saturated seedbed (WFPS > 0.85) with `downForcePsi: 130` yields the 0.93 heavy-downforce haircut from the live wetness input; assert `plantingSeedbedFactor` output matches the published advisory direction.
- **Negative:** a dry seedbed (WFPS < 0.4) with `downForcePsi: 20` yields the 0.95 light-downforce haircut; out-of-range inputs are clamped, never throw `RangeError`.

---

## Resolved since prior audit

| Prior ID | Status | Current source evidence |
|---|---|---|
| SP-03 | **Resolved** (source-verified) | `src/farmbench/engine/timing-curves.ts#crustingStandFactor` (236–248) is explicitly deprecated (`@deprecated` prose, delegates to `crustingEmergenceLossFraction(..., 'loam')`) and has **no live caller**; the work moved to `crustingEmergenceLossFraction` (450), whose live callers pass the actual texture: `crop-zones.ts#cropWeatherStress` line 1871 (`field.soil.texture`) and `observability.ts#get_replant_advice` lines 2769–2772 (`field.soil.texture`). The prompt's post-remediation note is confirmed by current source. |

Historical context only (not used to establish current status): the prompt's "Current implementation notes (post-remediation)" preserved SP-01/SP-02/SP-03 and F-SP-01/02/03. SP-01 re-derives here as F-SP-02; SP-02/F-SP-03 remain open as F-SP-03; F-SP-01 is confirmed High. No `agent-readiness*/`, `code-quality*/` or sales/environmental report was consulted to establish any current finding.
