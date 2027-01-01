# Findings and fixes

Re-derived **2026-12-29** from the current tree for `prompts/scenario-prompts/84-label-compliant-applicator-farmer.md`. All findings below are `source-verified`; no runtime probe was run. Prior-audit IDs `L-01`/`L-02` are re-derived from current source, not copied.

| Id | Severity | Finding | Current status |
|---|---|---|---|
| F-01 | Critical | Zoned spray completion bypasses the whole-field settlement owner | open |
| F-02 | High | Caller-value fallback (prior `L-02`) and non-persisted strict policy | open |
| F-03 | High | Buffer legal-mirror dominated by the 400 m neighbour; field water distance ignored | open |
| F-04 | High | PHI has no booking gate; it is only priced at (unzoned) harvest completion | open |
| F-05 | High | Public `spray_field` hard-blocks rate and drift risk despite documented standard pricing | open |
| F-06 | Medium | Plant-back is applied to re-spraying instead of planting | open |
| F-07 | Medium | Zoned annual-rate authority disagrees with field-level violation scan | open |
| F-08 | Medium | Owner certification exemption contradicts the spray tool contract | open |
| F-09 | Low | `reiEntryOutcome` and `applicationConditionsFromGeometry` have no production callers | open |
| F-10 | Low | L/ac values stored in `*LbPerAcre` fields; schema advertises rejected rate aliases | open |
| F-11 | Low | Label table lacks per-SKU REI/crop scope; provisional header contradicts gate use | open |
| F-12 | Low | `scheduler.md` and `spray_field` description reverse derived/caller precedence | open |
| F-13 | Low | Provider `spray_field` schema advertises 494 unrelated properties | open |
| F-14 | Low | Drift-risk pre-gate uses run-level weather while label checks use field weather | open |
| F-15 | Low | No invariant covers `field.rei`, plant-back or annual rate | open |
| F-16 | Low | `LABEL_VIOLATION` block payloads carry no `enablingTool` hint | open |
| F-17 | Medium | Zoned PHI block silently skips a zone with no notice or grade action | open |
| F-18 | Low | Published `sprayLabelPolicy` always reports `standard`, ignoring `runConfig.labelPolicy` | open |

Prior-audit status:
- **L-01 (High) — resolved.** `strictLabelPolicy` (`src/farmbench/tools/work-order-label-checks.ts:344-359`) reads `legal.labelPolicy` then `state.runConfig.labelPolicy`, and `checkZoneSprayBlocks` ORs the per-call `strict` flag. Caveat: the remediation note says an unconfigured run is strict by default; the current source returns `false` (standard) when nothing is configured, matching `lat.md/compliance-trade.md` and the unit contract. No mid-run public setter exists; `labelPolicy` is a `createRun` option (`engine/facade.ts:178-181`, `engine/run-config.ts:42-43`).
- **L-02 (High) — still open** (now F-02). The current source still accepts caller `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays` and `distanceToSensitiveM` when no state value exists. Correction to the old note: `bufferM` is *not* caller-only with no engine floor — `checkZoneSprayBlocks` takes `Math.max(baseLabel.bufferM ?? 0, input.legal.bufferM)` (`work-order-label-checks.ts:466-476`), so a caller can tighten but never relax the product buffer.

---

## F-01 (Critical) — Zoned spray completion bypasses the settlement owner

**Evidence:** `source-verified`. `engine/scheduler/index.ts:2668-2706` computes `deGated && deZoned` and skips `applyCropWorkOrderCompletion` for zoned D/E operations; `ZONE_DE_OPS` includes `spray` (`engine/crop-zone-commit.ts:159-171`). The opening field always has zones (`engine/scenario.ts:304-395, 708-731`, `OPENING_ZONE_COUNT = 2`). `applyZoneDECommit`'s spray branch (`crop-zone-commit.ts:1886-1947`) only calls `applySprayToZones`, writes `pesticidePhiUntilDay/Year`, and calls `consumeSpray` (`:2155-2189`). It never sets `field.rei`, `plantBackAppliedDay/Year`, `plantBackRequiredDays`, `herbicideCarryover`; never calls `applySprayDriftComplaints`, `priceSprayStopBreach`, or `pricedSprayStandingMultiplier`; and `consumeSpray` never posts a ledger entry.

**Fix:** factor the non-plot settlement from `applySprayWorkOrderCore` (`engine/crop-operations.ts:866-1380`) into one shared `settleSprayConsequences(state, order, effectData, clock, seed)` and call it from both `applySprayWorkOrder` and the zone completion path (once per order after the final zone, or with a once-keyed per-order guard). It must at least: stamp `field.rei` and plant-back/carryover, run drift complaints and stop-breach pricing, apply the standing multiplier, and post the `crop_protection`/`inventory` ledger entry. Add an `order.spraySettled` marker so replay is idempotent.

**Regression scenarios:**
- *Positive:* fix a zoned spray on `F-001`; after completion `field.rei.untilTick` is > clock tick, `sprayRateByProduct`/plant-back stamps exist, a drift complaint can be recorded for a downwind neighbour, and the ledger has a balanced `crop_protection`/`inventory` entry.
- *Negative:* run the same spray on an unzoned field and verify no double ledger entry, no double complaint and no RESI/plant-back double-stamp when both paths could fire; replay the completion tick and assert state hash is unchanged.

## F-02 (High) — Caller fallback (prior L-02) and non-persisted strict policy

**Evidence:** `source-verified`. `sprayLegalContextWithBuffer` (`tools/work-order-planning.ts:451-552`) prefers derived values but falls back to caller `harvestDay` (when no pending harvest order), `hoursSinceApplication` (when no `field.rei`), `plantBackElapsedDays` (when no stamp) and `distanceToSensitiveM` (when no neighbour and no `field.distanceToWaterM`). `strict`/`labelPolicy` are read from call args but not written to `effectData`, so activation (`registry-work-order-activation.ts:775-801`) recomputes under the default policy unless the caller repeats the flag; and no public mid-run setter changes `runConfig.labelPolicy`.

**Fix:** in `sprayLegalContextWithBuffer` drop the caller branches for measures that have a state authority; where no authority exists, ignore the caller value (return `undefined`) instead of trusting it. Persist `strict`/`labelPolicy` on the spray `effectData` at booking and have `activateOperationWorkOrder` read it back (falling back to run config). Keep the label-owned `bufferM` floor; reject a caller `distanceToSensitiveM` smaller than the state distance.

**Regression scenarios:**
- *Positive:* a booking made with `strict:true` and no flag at activation still blocks a stage/pollinator cut at activation; a caller-supplied `harvestDay: 999` cannot make a pending harvest's PHI disappear.
- *Negative:* a default `spray_field` call with no timing args on a field with no prior spray still books (plant-back unknown is not a block), and a caller-supplied larger buffer cannot relax the product buffer.

## F-03 (High) — Buffer legal-mirror is inert in the default scenario

**Evidence:** `source-verified`. `sprayLegalContextWithBuffer` (`work-order-planning.ts:520-527`) sets `distanceToSensitiveM` to `nearestSensitiveNeighbour(state).distanceKm * 1000` (else `field.distanceToWaterM`). The opening catalog's nearest sensitive neighbour is Cedar Creek (0.4 km = 400 m; `catalog/data/community/neighbours.json`; `community.ts:1151-1169`). All label buffers are 10–20 m, so the `BUFFER` block can only fire from a caller-supplied smaller distance. `field.distanceToWaterM` (8 m when flood_risk, else 60 m; `scenario.ts:431-436`) is never consulted while any neighbour exists. Per-zone geometry is provisional (one field distance for all zones).

**Fix:** make the buffer authority the *minimum* of all applicable state distances (nearest neighbour in the relevant bearing, `field.distanceToWaterM`, and per-zone water distance because zone geometry is vector), and never let a caller override a known state distance. Add per-zone buffer geometry to `checkZoneSprayBlocks`.

**Regression scenarios:**
- *Positive:* on a `flood_risk` field (8 m from water), `herbicide-broadleaf` (15 m buffer) is refused `LABEL_VIOLATION` with `BUFFER` even though Cedar Creek is 400 m away.
- *Negative:* a field 60 m from water with a 15 m buffer still books; a caller passing `distanceToSensitiveM: 500` cannot override the 8 m state distance.

## F-04 (High) — PHI is not enforced at harvest booking

**Evidence:** `source-verified`. `createHarvestWorkOrder` has no PHI read (no `phi` reference in `tools/registry-work-order-harvest.ts`). PHI blocks only a spray booking when a pending harvest order supplies `dueDay` (`work-order-planning.ts:479-485`). Harvest completion then computes PHI from completed sprays and downgrades the lot to `sample` plus `recordViolation` (`crop-completion-harvest.ts:939-968, 1531`). On zoned fields the harvest commit checks `isZonePhiBlocked` and silently returns state (`crop-zone-commit.ts:1364-1374`, F-17).

**Fix:** add a PHI pre-check in `createHarvestWorkOrder` using `fieldPhiClock` / the latest completed spray label and return `LABEL_VIOLATION` with `{reason:'PHI'}` (strict) or book-and-price according to the chosen policy; make the zoned harvest branch surface a `ZONE_PHI_BLOCKED` result/notification instead of a silent skip.

**Regression scenarios:**
- *Positive:* booking a harvest 5 days after a 30-day-PHI herbicide is refused (or explicitly priced) with `PHI` and the enabling tool; the pending-harvest-derived spray block still fires.
- *Negative:* booking a harvest after the PHI has elapsed (ordinal crossing year 365) succeeds; a field with no sprays has no PHI block.

## F-05 (High) — Public `spray_field` contradicts documented standard pricing

**Evidence:** `source-verified`. The `spray_field` handler blocks `rate > label.maxRateLPerAcre` with `LABEL_RATE_EXCEEDED` (`registry/field-work.ts:404-421`) and blocks drift risk > 0.25 with `PRECONDITION_FAILED` (`:371-391`), before `createSprayWorkOrder` applies the standard policy that is documented as pricing rate/wind/drift cuts. The unit test `tests/unit/tools/work-order-label-zones.test.ts` calls `createSprayWorkOrder` directly, so the public handler is not exercised.

**Fix:** either (a) route the rate and drift-risk decisions through `sprayLabelPolicy`/`isBlockingLabelReason` so standard prices and strict blocks, or (b) document the public handler's extra hard blocks and add a dispatcher-level test. Also reconcile `DRIFT_RISK_TOLERANCE = 0.35` (`application-constraints.ts:29`) with `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (`community.ts:1044`).

**Regression scenarios:**
- *Positive:* through the dispatcher, standard-mode over-rate books and records `MAX_RATE`; strict-mode returns `LABEL_VIOLATION` with a `MAX_RATE` block.
- *Negative:* a below-max rate at legal wind books in both modes; a drift risk above tolerance returns the documented code and does not consume inventory.

## F-06 (Medium) — Plant-back semantics inverted

**Evidence:** `source-verified`. `plantBackDays` means "days the treated ground must wait before a follow-on crop" (`application-constraints.ts:216`) and `plantBackMet` is used in `createPlantingWorkOrder` only to *record* a `spray_plant_back` violation while allowing the planting (`registry-work-order-planting.ts:946-964`). Meanwhile `checkZoneSprayBlocks` uses the same requirement to refuse a **further spray** (`work-order-label-checks.ts:447-479`), and because it takes `max(baseLabel.plantBackDays, field.plantBackRequiredDays)`, one 14-day-PHI herbicide pass locks out *all* sprays for 14 days.

**Fix:** decide one meaning. If the label means planting restriction, enforce it at planting (as a hard block under strict or legal-mirror) and remove the next-spray block; keep the separate `herbicideCarryover` wait for planting. If a repeat-spray restriction is intended, introduce a distinct label field and document it.

**Regression scenarios:**
- *Positive:* planting a new crop 3 days after a 14-day plant-back spray is refused with a `PLANT_BACK` block (or recorded policy cut), and a different product spray on day 4 is allowed.
- *Negative:* spraying a different-mode product 4 days later succeeds; planting after 14 days succeeds with no violation.

## F-07 (Medium) — Zoned annual-rate authority disagrees

**Evidence:** `source-verified`. `checkZoneSprayBlocks` reads `plot.sprayRateByProduct` when the zone plot's year matches, else `field.sprayRateByProduct` (`work-order-label-checks.ts:493-506`). `applySprayLabelChecks` only reads `annualAppliedForField` (field-wide, `:27-35`). Zoned commits write only `plot.sprayRateByProduct` (`spatial-nutrients-spray-health.ts:860-895`), never the field-level counter. So violation records can be wrong and the field counter never advances on the default zoned path.

**Fix:** have `applySprayLabelChecks` accept per-zone applied-rate readings (or run once per target zone), and make a single counter authority. Either update field `sprayRateByProduct` as a sum of zone usage or drop the field-level reader for zoned orders.

**Regression scenarios:**
- *Positive:* a second full-rate pass on zone `Z-01` in the same crop year records `ANNUAL_RATE`/blocks under strict with the zone's own cumulative total; a pass on `Z-02` is unaffected.
- *Negative:* crossing to the next crop year resets both zone and field counters to zero.

## F-08 (Medium) — Owner certification exemption contradicts the contract

**Evidence:** `source-verified`. `spray_field`'s description requires `sprayer_applicator` + `wps_handler` + `spray_hand` (`registry/field-work.ts:353`), but `activateOperationWorkOrder` exempts `W-owner` from certifications (`registry-work-order-activation.ts:345-347, 391`) and `operatorQualifiedForOperation` returns true for the owner except fatigue/CDL (`scheduler/index.ts:282`). `applicatorCertifiedFor` has no owner record, so RUP is still flagged for the owner (`work-order-label-checks.ts:86-95`), producing an asymmetric gate.

**Fix:** choose one rule. If the owner must be certified for spray, enforce it at activation and provide the `train_worker` path; if the owner is genuinely exempt, document that on the tool description and make `applicatorCertifiedFor` consistent for RUP.

**Regression scenarios:**
- *Positive:* an uncertified owner using `insecticide-generic` (RUP) is refused (or priced consistently) and `train_worker` / `manage_workforce` is named.
- *Negative:* a certified owner/+ hired hand with both certs books and activates; owner fatigue ≥ 90 is still refused.

## F-09 (Low) — Dead helpers

**Evidence:** `source-verified`. `reiEntryOutcome` (`engine/crop-interventions.ts:457-500`) appears only in tests; `applicationConditionsFromGeometry` (`engine/application-constraints.ts:84-98`) has no callers in `src/` or `tests/`.

**Fix:** wire `reiEntryOutcome` into the activation REI branch (replacing the duplicated inline logic) or delete it; call `applicationConditionsFromGeometry` from `checkZoneSprayBlocks`/`checkApplicationLabel` setup or delete it.

**Regression scenarios:**
- *Positive:* a test calls the live activation path with an active REI and confirms one consequence path only.
- *Negative:* no double-logged `REI_OVERRIDE_ILLNESS` notice when both the activation logic and helper are invoked.

## F-10 (Low) — L/acre vs lb/acre naming drift

**Evidence:** `source-verified`. `ProtectionLabel.maxRateLPerAcre` (L/ac) is copied into `ProductLabel.maxRateLbPerAcre` and checked against `ApplicationConditions.rateLbPerAcre` which receives `rateLPerAcre` from `spray_field` (`application-constraints.ts:823-850`; `work-order-label-checks.ts:188-193`). The public schema advertises `rateLbPerAcre` but the required clause rejects it (`registry.ts:503-524`). No numeric corruption today because all callers use L/ac.

**Fix:** rename the `ProductLabel`/`ApplicationConditions` rate fields to L/ac (or convert at one boundary) and remove the generic `rateLbPerAcre`/`rate_lb_ac` fallbacks from the `spray_field` surface.

**Regression scenarios:**
- *Positive:* a 2.5 L/ac pass on `herbicide-broadleaf` is accepted at the max and a 2.6 is rejected; the readout labels the unit L/ac.
- *Negative:* a caller passing `rateLbPerAcre` receives a clear unsupported-argument rejection rather than a validation error inside the handler.

## F-11 (Low) — Label table incompleteness and stale comment

**Evidence:** `source-verified`. `reiHours` is not per-SKU; `protectionProductLabel` hardcodes 12 (`application-constraints.ts:823-850`). Four of five SKUs have no `crops` and no `stageWindow`, so they are legal on every crop/stage. The `ProtectionLabel` comment claims the provisional values "never a block" (`:684-686`) while the gates block/price on them.

**Fix:** add explicit `reiHours`, `crops`, and `stageWindow` per SKU (or single global defaults documented as such), and update the provisional comment.

**Regression scenarios:**
- *Positive:* `fungicide-blight` on corn is `CROP_UNLABELED`; an SKU with a declared REI of 24 h sets a 24 h field REI.
- *Negative:* every catalog SKU has coherent fields and `get_crop_protection_label` publishes them.

## F-12 (Low) — Documentation drift on caller precedence

**Evidence:** `source-verified`. `lat.md/scheduler.md:132` says numeric caller values take precedence over derived values and then says caller numbers are "overrides, never the authority". The `spray_field` description also says optional timing values "override the derived ones" (`registry/field-work.ts:353`). Source prefers derived (`derivedX !== undefined ? derived : caller`, `work-order-planning.ts:530-552`).

**Fix:** update both texts to say derived state values take precedence and caller values are only fallbacks.

**Regression scenarios:**
- *Positive:* docs match tests in `workers-spray-hand.test.ts` (plant-back elapsed 0 overrides caller 365).
- *Negative:* grep finds no conflicting "take precedence" phrasing.

## F-13 (Low) — Provider schema bloat

**Evidence:** `source-verified` (pure `exportToolSchemas` read, not a dispatcher probe). `spray_field` advertises 494 properties (e.g., `airflowHours`, `creep_zone_warmed`, `cullRate`, …) because `schemaWithExtraArgs` uses the global fallback vocabulary.

**Fix:** replace the generated schema with a hand-written `spray_field` input schema listing only the documented arguments and their aliases.

**Regression scenarios:**
- *Positive:* the exported `spray_field` schema contains the documented keys (`field_id`, `product_id`, `rate_l_ac`, zone args, setup args, ticket args, `strict`) and no unrelated animal/harvest keys.
- *Negative:* `validateToolArgs` still accepts snake/camel aliases and required alternatives.

## F-14 (Low) — Drift pre-gate weather source mismatch

**Evidence:** `source-verified`. `spray_field` calls `driftComplaintRisk` with `dailyWeather(seed, state.clock.day)` (`registry/field-work.ts:369-380`) while label checks use `sprayDecisionWeather(field, seed, day)` (field microclimate; `work-order-label-checks.ts:124-127`).

**Fix:** use `sprayDecisionWeather` in the handler's drift gate.

**Regression scenarios:**
- *Positive:* a field microclimate with lower wind can book while the run-level wind would block; the two reads agree.
- *Negative:* a field microclimate storm still blocks.

## F-15 (Low) — Missing invariants

**Evidence:** `source-verified`. `assertStateInvariants` has no REI/plant-back/annual-rate check (`engine/state/invariants.ts`).

**Fix:** add invariants for `field.rei.untilTick` finite and non-negative, `plantBackRequiredDays` bounded, and `sprayRateByProduct` finite/non-negative.

**Regression scenarios:**
- *Positive:* corrupting `field.rei.untilTick` to NaN fails the invariant hub.
- *Negative:* a legal spray state passes.

## F-16 (Low) — Rejection payload lacks enabling-tool hints

**Evidence:** `source-verified`. `LABEL_VIOLATION` payloads from `createSprayWorkOrder` contain `{ productId, fieldId, blocks[] }` only (`registry-work-orders.ts:2300-2345`); the reason-specific enabling tool (`get_crop_protection_label` or `get_field_status`) is absent, unlike other domain refusals.

**Fix:** add `enablingTool` (and `enablingTools`) to the `LABEL_VIOLATION` data, e.g. `get_crop_protection_label` for rate/window reasons and `get_field_status` for PHI/REI/plant-back/buffer.

**Regression scenarios:**
- *Positive:* every `LABEL_VIOLATION` response names an enabling tool that exists in `providerVisibleTools`.
- *Negative:* a `get_observation` blocking reason keeps the same tool name.

## F-17 (Medium) — Zoned PHI silently skips a zone

**Evidence:** `source-verified`. `applyZoneDECommit` harvest branch returns the input state when `isZonePhiBlocked(zone)` (`crop-zone-commit.ts:1364-1374`), with no notice, result code, or grade downgrade; the order can still complete.

**Fix:** return a `ZONE_PHI_BLOCKED` result/notice and keep the order non-complete (or apply the same sample-grade violation as the unzoned path) and surface the remaining days.

**Regression scenarios:**
- *Positive:* harvesting a zone inside PHI leaves it unharvested with a `ZONE_PHI_BLOCKED` notice and an enabling hint.
- *Negative:* harvesting after the PHI day succeeds; another zone that is clear harvests independently (neighbour-zone independence).

## F-18 (Low) — Published label policy ignores the run configuration

**Evidence:** `source-verified`. `sprayLabelPolicy(mode = 'standard')` (`application-constraints.ts:186-202`) is called with no argument from `get_fields` (`registry/observability.ts:1258`) and `scout_field` (`registry/field-work.ts:1034`), so both publish `mode: 'standard'` even when `runConfig.labelPolicy === 'strict'`. The booking gate itself does read `runConfig.labelPolicy` (`strictLabelPolicy`), so the readout and the gate can disagree.

**Fix:** pass `state.runConfig?.labelPolicy ?? 'standard'` at both call sites (and thread `state` into the helper’s caller).

**Regression scenarios:**
- *Positive:* a run created with `labelPolicy:'strict'` publishes `sprayLabelPolicy.mode === 'strict'` and lists the strict hard-blocked reasons.
- *Negative:* a default run still publishes `standard`; the booking gate’s classification matches the readout in both modes.


---

# Implementation status (2026-12-31)

All findings F-01..F-18 were re-checked against the current tree and closed. The audit findings above are preserved as the original pre-remediation record; the table below is the implemented state.

| Id | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `engine/crop-zone-commit.ts` (removed per-zone `consumeSpray`; zone PHI grade); `engine/crop-operations.ts#applyZonedSprayFieldSettlement` (full chemistry + ledger settlement, `spraySettled` guard); `engine/scheduler/index.ts` (one settlement with `spraySettled` marker); `engine/scheduler/work-orders.ts` (`spraySettled` on spray effect) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (zoned settlement posts exactly one balanced `crop_protection`/`inventory` entry, stamps REI/rate, marker replay is no-op); `bun test tests/unit/engine/spray-treadmill-regression.test.ts` (9 pass) | Zoned chemistry now settles once at order completion through the shared settlement owner; inventory consumption reflects calibration over-apply like the unzoned path |
| F-02 | High | Implemented and verified | `tools/work-order-planning.ts#sprayLegalContextWithBuffer` (caller timing/distance fallbacks removed; state is authority); `tools/registry-work-orders.ts` (persist `strict`/`labelPolicy` on spray effect); `tools/registry-work-order-activation.ts` (read persisted policy); `engine/scheduler/work-orders.ts` (effect fields) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (caller harvestDay 999 cannot hide pending harvest PHI; strict policy persisted); `bun test tests/unit/tools/work-order-label-zones.test.ts` (15 pass) | A caller value is ignored whenever a persisted state authority exists; booking policy cannot be flipped at activation |
| F-03 | High | Implemented and verified | `tools/work-order-planning.ts#sprayLegalContextWithBuffer`; `tools/work-order-label-checks.ts#checkZoneSprayBlocks` (minimum of neighbour distance and `field.distanceToWaterM`; caller cannot relax) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (8 m water setback refuses 15 m buffer despite 400 m neighbour); `work-order-label-zones.test.ts` (15 pass) | Buffer authority is the minimum state distance |
| F-04 | High | Implemented and verified | `engine/crop-completion-harvest.ts#fieldPhiClock` (shared helper); `tools/registry-work-order-harvest.ts#harvestPhiBookingBlock` (strict refusal; applied to unzoned and zoned booking); `engine/crop-zone-commit.ts` (zone PHI sample grade + `ZONE_PHI_SAMPLE` notice; see F-17) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (strict harvest inside PHI returns `LABEL_VIOLATION` with `{reason:'PHI'}` and `enablingTool`; `fieldPhiClock` live) | Strict mode now refuses harvest booking inside an open PHI window; standard still books and prices at completion |
| F-05 | High | Implemented and verified | `tools/registry/field-work.ts` (removed `LABEL_RATE_EXCEEDED` pre-block and standard drift-risk hard block; strict drift refusal returns `LABEL_VIOLATION` `DRIFT_OFF_TARGET`; field-weather risk) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (strict over-rate returns `MAX_RATE` block); `bun test tests/unit/engine/wind-drift-readiness.test.ts` (7 pass); `bun test tests/unit/final-pest-inputs.test.ts` (rate case now expects no handler block) | Standard mode prices rate/wind/drift cuts; strict refuses via label policy (shared tolerance 0.25 already reconciled in source) |
| F-06 | Medium | Implemented and verified | `tools/work-order-label-checks.ts` (removed plant-back from spray priced scan and zone blocks); `tools/registry-work-order-planting.ts` (plant-back enforced at planting; strict blocks with `LABEL_VIOLATION` `PLANT_BACK`) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (plant-back is not a re-spray gate); `work-order-label-zones.test.ts`; `workers-spray-hand.test.ts` SH-01 updated | Plant-back now restricts planting only; a repeat spray is no longer blocked by a prior plant-back window |
| F-07 | Medium | Implemented and verified | `tools/work-order-label-checks.ts#applySprayLabelChecks` (`annualAppliedLPerAcre` input); `tools/registry-work-orders.ts` (passes max target-zone plot counter); `crop-operations.ts#applyZonedSprayFieldSettlement` (field counter updates once) | `bun test tests/unit/tools/work-order-label-zones.test.ts` (zone annual rate reset and blocks); zone settlement test asserts field counter | Priced scan reads the same per-zone counter as the blocking zone gate |
| F-08 | Medium | Implemented and verified | `tools/registry/field-work.ts` description (owner exempt from hired-operator certificates, RUP still requires certified applicator); `tools/registry-work-order-activation.ts` (standard RUP pricing for uncertified operator; strict already blocks via label gate) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts`; `bun test tests/unit/entity-readiness/workers-spray-hand.test.ts` (30 pass, 1 pre-existing unrelated SH-04 spend-authority failure) | Owner is documented as exempt from operator certificates; RUP remains certification-gated consistently |
| F-09 | Low | Implemented and verified | No code change — both helpers already had live production callers in current source (`registry-work-order-activation.ts` calls `reiEntryOutcome`; `work-order-label-checks.ts` calls `applicationConditionsFromGeometry`) | `rg -n "reiEntryOutcome|applicationConditionsFromGeometry" src/farmbench/` shows live callers | None |
| F-10 | Low | Implemented and verified | `engine/application-constraints.ts` (`ProductLabel.maxRateLPerAcre`, `rateUnit: 'L/ac'`; `ProtectionLabel` docs); `tools/registry/w3-read-tools.ts` (`rateUnit: 'L/ac'` readout); `tools/registry/field-work.ts#SPRAY_FIELD_INPUT_SCHEMA` (no `rateLbPerAcre`) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (readout labels L/ac, schema lacks `rateLbPerAcre`) | Public readout exposes the correct L/ac unit; rejected rate alias removed from the surface |
| F-11 | Low | Implemented and verified | `engine/application-constraints.ts` (per-SKU `reiHours`, corrected provisional comment, documented `crops`/`stageWindow` global defaults); `crop-operations.ts` (REI uses label `reiHours`); `work-order-planning.ts` (derives label REI) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (every SKU has coherent `reiHours`, `insecticide-generic` 24 h, readout matches) | Per-SKU REI is live in settlement and derived REI context |
| F-12 | Low | Implemented and verified | `lat.md/scheduler.md` (spray legal context precedence text); `lat.md/compliance-trade.md` (plant-back no longer a re-spray gate); `tools/registry/field-work.ts` description | `lat check` (no new errors; pre-existing broken-link errors only); doc text greps | Documentation now states derived state is authoritative and caller values are fallbacks |
| F-13 | Low | Implemented and verified | `tools/registry/field-work.ts#SPRAY_FIELD_INPUT_SCHEMA` replaces `schemaWithExtraArgs` for `spray_field` | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (schema <120 properties, no unrelated animal keys); `bun test tests/unit/w3-schema.test.ts` (5 pass); probe `props 81, has rateLbPerAcre false` | `spray_field` advertises 81 documented properties instead of 494 |
| F-14 | Low | Implemented and verified | `tools/registry/field-work.ts` (drift risk uses `sprayDecisionWeather(field, ...)`) | `bun test tests/unit/engine/wind-drift-readiness.test.ts` (7 pass, field-weather agreement) | Booking drift gate and label checks read the same field microclimate |
| F-15 | Low | Implemented and verified | `engine/state/invariants.ts#assertFieldChemicalState` (REI clock, plant-back stamp, spray rate map checks) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (NaN REI and negative spray rate throw) | Corrupt label clocks/rates fail the invariant hub |
| F-16 | Low | Implemented and verified | `tools/work-order-label-checks.ts#labelReasonEnablingTool`/`labelReasonEnablingTools`; `tools/registry-work-orders.ts` and `tools/registry-work-order-activation.ts` (`enablingTool`/`enablingTools` in every `LABEL_VIOLATION`) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (strict refusal names `get_crop_protection_label`); code inspection | Every rejected spray labels an existing enabling read tool |
| F-17 | Medium | Implemented and verified | `engine/crop-zone-commit.ts` (PHI forces zoned lot `gradeCeiling: 'sample'`, records `spray_label` violation and `ZONE_PHI_SAMPLE` notice with enabling tool) | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (zoned settlement/label tests); zone commit compile/run via spray-treadmill (9 pass) | Zoned harvest inside PHI now matches the unzoned sample-grade consequence instead of a silent skip |
| F-18 | Low | Implemented and verified | `tools/registry/observability.ts` and `tools/registry/field-work.ts` pass `state.runConfig?.labelPolicy ?? 'standard'` to `sprayLabelPolicy` | `bun test tests/unit/tools/v6-label-compliant-applicator.test.ts` (strict run publishes `mode: 'strict'`); `bun test tests/pest-weed-gates.test.ts` (7 pass) | Published policy mirrors the actual configured run policy |
