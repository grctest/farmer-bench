# Verification record — seedbed and plant-population farmer

## Audit contract and what was actually done

| Constraint / action | Record | Evidence class |
|---|---|---|
| Prompt fully read | `prompts/scenario-prompts/57-seedbed-plant-population-farmer.md` (83 lines) | source-verified |
| Design docs read before forming findings | All non-test `lat.md/*.md` files consulted; focus docs `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `crop-operations.md`, `crops.md`, `machinery-labor.md`, `weather.md`, `scheduler.md`, `tool-domains.md`, `lat.md/lat.md`, `provenance-integrity.md`, plus root `README.md`; `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/`, `deferred/` not read | source-verified |
| Source-first | Current findings derived from current source before consulting any prior report; no `agent-readiness*/`, `code-quality*/` or sales/environmental audit used to establish a finding | source-verified |
| Tests | **Not run** (`bun test` / harness / CI forbidden by operator) | source-verified (constraint) |
| Full check chain | **Not run** | source-verified (constraint) |
| Live model provider / LLM API | **Not invoked** (explicitly forbidden) | source-verified (constraint) |
| Fixed-seed dispatcher probe | **Skipped** — no explicit operator authorization; runtime behavior **not re-probed** | source-verified (constraint) |
| Source modification | None; only these report markdown files written | source-verified (constraint) |
| Evidence classes used | **source-verified** (derived from current source/docs), **committed-artifact** (dated design-doc/CHANGELOG claims), **historical** (prior finding IDs from the prompt), **runtime-probed** (none in this report) | source-verified |

## Scenario / evidence context

| Item | Value | Source |
|---|---|---|
| Seed | `1` (persona example `--seed 1`); used only as the label for source reasoning, not executed | prompt §2; `lat.md/weather.md#Seed and rate authority` |
| Ruleset id | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig`, line 233 |
| Config id | `standard` | `src/farmbench/engine/scenario.ts`, line 769 |
| Spatial defaults | `zonesEnabled: true`, grid enabled, 1 m cells | `run-config.ts#SPATIAL_DEFAULTS` lines 80–84; `lat.md/crops.md` line 7 |
| Opening field | `F-001`, 40 acres, two ~20-acre strips with contrasting yield potential and per-zone soils | `scenario.ts#buildOpeningStripZonesForField` 322–375; `buildStartingState` 729–750 |
| Active domains | field_work, observe, scheduler, finance, machinery, labour, markets; `plant_field` has no `prerequisite` and is phase `'*'` | `registry/field-work.ts#fieldWorkToolEntries` 287–366; `registry.ts#availableToolsForState` 1054–1088 |
| Horizon | 365 days / 4 phases; terminal NAV basis | root `README.md` 13–14, 23; `lat.md/simulation.md` |
| Persona scope | populations, seedbed, downforce, replant on true failure; no fertility/pests/market management except establishment-driven | prompt §2, §5 |

**Committed-artifact note.** `lat.md/` design docs and `CHANGELOG.md` are dated, source-linked evidence of intent and history. They are not proof that today's dispatcher succeeds; every current claim in this report is re-derived from source. `CHANGELOG.md` line 143 ("Planted stands stamp emerged population every tick", "seedbed population factor converts lb/ac and bu/ac seed rates", "implausible target population is refused at booking") is **committed-artifact**; its source counterparts were re-verified (`crop-zones.ts#cropWeatherStress` 1865–1888, `crop-interventions.ts#plantingSeedbedFactor` 72–96, `registry-work-order-planting.ts` 1032–1058).

## Trace chain actually followed (source-verified)

1. `tools/registry.ts#TOOL_REGISTRY` (844–905) — assembly, dry-run wrapping, provider schema; `#TOOL_BY_NAME` (908–917) throws on duplicate names; `#providerVisibleTools` (968–970) filters `placeholder`/`agentSafe`; `#availableToolsForState` (1054–1088) applies phase, `available`, `prerequisite`, livestock gates.
2. `runner/dispatcher.ts#invokeToolCore` (1084+) — phase gate (1178), prerequisite domain (1265–1275), `normalizeToolArgKeys` + `validateToolArgs` (1361–1362), dry-run (1385), error classification (1535–1582). `runner/tool-validation.ts#validateToolArgs` (252–327) raises on unsupported args; `unsupportedToolArgs` (134) and `ignoredArgPolicyReport` (191).
3. `tools/registry/field-work.ts#fieldWorkToolEntries` (287–366) — `plant_field`, order 11, phase `'*'`, domain `field_work`, `schemaWithExtraArgs('plant_field','field_work', ZONE_SCOPE_PROPERTIES)`; handler routes to `createPlantingWorkOrder`.
4. `tools/registry-work-order-planting.ts#createPlantingWorkOrder` (661–1793) and `#createZonedPlantingWorkOrder` (1800–2282) — crop/variety lookup, zone route (828–840), seed units/population/inventory/cost, depth/target/downforce/plate/meter/cleanout gates, programme gate, work-order creation, binding, seed charge, result data.
5. `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` (2786–2806) / `#activateCropWorkOrderCore` (2656–2784); `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (274+); `tools/registry-work-order-activation.ts#activateOperationWorkOrder` (650–689 re-checks seed SKU when a lot is stamped).
6. `engine/scheduler/index.ts#runScheduler` (655+) — seed settlement at first bind (1440–1499), zone completion (1138–1177), whole-field completion skip for zoned orders (2651–2686); `postWorkOrderCosts` posts fuel/wear.
7. `engine/crop-completion.ts#applyCropWorkOrderCompletion` (1738+) → `#applyPlantCompletion` (950–1234+: seed lot factor 876, setup 977–984, seedbed 1027–1044, stand 1117–1182, compaction 1183–1225) and `engine/crop-zone-commit.ts` (830–997) → `engine/crop-zones.ts#plantZone` (485–601).
8. Establishment authorities: `catalog/seed-populations.ts#seedRateSeedsPerAcre` (203–221), `#seedPopulationForCrop` (229–265); `engine/crop-interventions.ts#plantingSeedbedFactor` (52–126), `#downForceEstablishmentFactor` (133–144); `engine/timing-curves.ts#crustingEmergenceLossFraction` (450), `#frostKillFactor` (251–266), `#replantTriggered` (559–575), `#replantTargetForCrop` (545–551), deprecated `#crustingStandFactor` (236–248); `engine/agronomy.ts#createAgronomySystem` / `#cropWeatherStress` caller at 1612.
9. Observation: `observability.ts#getFieldStatus` (495–1214), `#getReplantAdvice` (2731–2813), `#getSoilStatus` (2295), `observe.ts#getSoilReport` (registry/observe.ts 905); `w3-read-tools.ts#get_seed_population_guide` (349–399), `#establishmentBlockFor` (85–105); `observe-alerts.ts#fieldDecisionProjection` (3427), stand alerts (1294–1326), `#noticeEnablingTool` (4562+); `observe.ts#buildObservation`.
10. Settlement/NAV/invariants: `engine/crop-valuation.ts#growingCropValueCents` (42–67); `engine/scoring.ts#computeNav` (1032), `#FORCED_LIQUIDATION_HAIRCUTS` (1054), zone NAV via `engine/realism/zone-nav.ts#zoneCropValues` (17–60) called at scoring 1469–1473; `engine/ledger.ts#postLedgerEntry` (150), `#hasLedgerOnceKey` (270), `#accountBalanceCents` (418); `engine/state/invariants.ts#assertStateInvariants` (127), `#assertWorkOrders` (904), `#assertCropStands` (1066).

## Evidence matrix — stage gates

Legend: ✅ pass (source-verified), ⚠️ partial (source-verified), ❌ fail/blocker (source-verified), ⏸ not re-probed.

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Exposed — exactly one `plant_field` registration | `fieldWorkToolEntries` order 11; no duplicate name; schema admits seed/depth/downforce/plate/meter/tender/SKU/machine/operator aliases (`input-schema-fallbacks.json` tools.plant_field) | source-verified | ✅ |
| Exposed — guide/status/advice tools registered once | `get_field_status` (observability 495), `get_replant_advice` (2731), `get_seed_population_guide` (w3 349), `get_soil_status` (observability 2295), `get_soil_report` (observe 905) | source-verified | ✅ |
| Reachable — phase/domain/prereq | `plant_field` phase `'*'`, domain field_work, no livestock prereq; opening field exists and is trafficable at start | source-verified | ✅ |
| Reachable — blocked fields name enabling op | `soilTrafficabilityReason`/`FIELD_NOT_TRAFFICABLE`, `PLOW_REQUIRED` (enabling `start_work_order`), `FROST_RISK`, `PLATE_MISMATCH` (enabling `configure_machine`), `INSUFFICIENT_INVENTORY` (enabling `order_input`); `noticeEnablingTool` normalizes hints | source-verified | ⚠️ (zoned drops plate/tender gates) |
| Executed — validation/normalization/idempotency | dispatcher guard chain + `validateToolArgs` + `normalizeToolArgKeys`; `seedSettled` once-key on effectData; `hasLedgerOnceKey` | source-verified | ✅ |
| Executed — whole-field establishment | `applyPlantCompletion` applies seedbed/downforce/setup/compaction, creates stand; scheduler skips it for zoned orders | source-verified | ⚠️ (zone-less only) |
| Executed — zoned establishment | `crop-zone-commit.ts#plantZone` gets only seedLotId/rowSpacingM; no seedbed/downforce/setup factor | source-verified | ❌ F-SP-04 |
| Effective — seed/cost math | `seedRateSeedsPerAcre` handles seeds/ac, lb/ac, bu/ac; pop factor capped at 1; out-of-band warning; `requireSeedInventoryForPlantOrder`; `provisionalCropSeedCostCents` (10% of gross) | source-verified | ✅ |
| Effective — target population default | caller-only target; guide publishes no default target; thin-stand alert gated on persisted target | source-verified | ⚠️ F-SP-02 |
| Effective — signed-programme SKU | whole-field derives SKU from state; zoned trusts caller `seedSkuId` and stamps it | source-verified | ❌ F-SP-01 |
| Observable — stand reads on opening | `get_field_status`/`get_replant_advice`/stand alerts read `field.cropStand`; opening stands live in zones | source-verified | ❌ F-SP-05 |
| Observable — wetness guidance | WFPS factors published in tool data; no settlement caller; settlement uses static saturation | source-verified | ⚠️ F-SP-06 |
| Settled — cash/inventory once | tool binds and marks `seedSettled`; scheduler consumes at first bind only; ledger debit seed / credit inventory or cash; `accountBalanceCents` recomputes cash | source-verified | ✅ |
| Settled — NAV includes stands | `zoneCropValues` sums non-failed zone stands by zone acres; `growingCropValueCents` zero for failed/non-annual; no stand for queued orders | source-verified | ✅ |
| Durable — invariants/tick/year | `assertStateInvariants` covers work orders and crop stands; harvest summaries and zone histories use year-indexed keys | source-verified / committed-artifact | ✅ |
| Repeatable & economical — full 365-day persona run | no dispatcher probe; profitability not established | not re-probed | ⏸ |

## Source-derived impossibility / defect proof (no runtime needed)

- On the shipped opening, `field.zones` is always non-empty (`scenario.ts#buildStartingState` 729–750), so `createPlantingWorkOrder` always returns `createZonedPlantingWorkOrder` (828–840). That handler's `effectData` (2117–2156) cannot contain depth/downforce/target/plate/meter/tender/weight/tyre, and the zoned settlement (`crop-zone-commit.ts#922-973`) cannot consume them. Therefore the persona's establishment levers cannot affect the stand on the opening — a source-verified impossibility for that path, independent of any runtime result. (source-verified)
- `plateMeterEstablishmentFactor`'s 0.7/0.9 mismatch branches are unreachable through `plant_field` because booking rejects the same mismatch (`registry-work-order-planting.ts#1254-1291`); the advertised priced mismatch is dead from the public surface. (source-verified)

## Bottom line

- **Technical support:** Partial. The whole-field chain is implemented and single-shot; the default zoned opening bypasses it and hides its stand from the persona's reads. Six source-verified findings (1 Critical, 2 High, 3 Medium); one prior finding (SP-03) resolved.
- **Economic viability:** Not verifiable. Runtime was not re-probed and no seed-1 persona profit figure is available. Source confirms seed and NAV accounting are once-only and stand-value-bearing, but that is technical support, not profitability.
