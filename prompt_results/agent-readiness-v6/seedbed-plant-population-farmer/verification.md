# Verification

Static, source-first re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. **No runtime probe was run** (no operator authorization), no `bun test`, no full check
chain, no live model provider.

## Anchor resolution (all 33 prompt anchors)

| Anchor | File | Line | Exported | Callers/uses in `src/` |
|---|---|---|---|---|
| `tools/registry/field-work.ts#fieldWorkToolEntries` | yes | present | yes | registry assembly |
| `tools/registry/scheduler.ts#schedulerToolEntries` | yes | present | yes | registry assembly |
| `tools/registry/observability.ts#observabilityToolEntries` | yes | present | yes | registry assembly |
| `tools/registry/w3-read-tools.ts#w3ReadToolEntries` | yes | present | yes | registry assembly |
| `catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | 203 | yes | planting handler, guide |
| `engine/crop-interventions.ts#plantingSeedbedFactor` | yes | 52 | yes | **only** `crop-completion.ts:1028` |
| `engine/crop-interventions.ts#downForceEstablishmentFactor` | yes | 133 | yes | via `plantingSeedbedFactor` |
| `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | 668 | yes | `plant_field` invoke |
| `tools/registry-work-orders.ts#createOperationWorkOrder` | yes | 833 | yes | planting handler |
| `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | yes | 2987 | yes | planting handler |
| `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | yes | 274 | yes | activation core |
| `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | yes | 143 | yes | activation core / binder |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | 1743 | yes | scheduler, hire-contractor, custom-job, coop |
| `engine/phenology.ts#createCropStand` | yes | 446 | yes | plant completions, zone plant |
| `engine/timing-curves.ts#crustingEmergenceLossFraction` | yes | 450 | yes | whole-field agronomy, replant advice |
| `engine/timing-curves.ts#frostKillFactor` | yes | 251 | yes | kill gates |
| `engine/timing-curves.ts#replantTriggered` | yes | 559 | yes | replant advice |
| `engine/agronomy.ts#createAgronomySystem` | yes | 1282 | yes | standard systems |
| `engine/crop-valuation.ts#growingCropValueCents` | yes | 42 | yes | zone/field NAV |
| `engine/soil.ts#isTrafficable` | yes | present | yes | trafficability gate |
| `engine/soil.ts#soilTrafficabilityReason` | yes | 466 | yes | field status |
| `engine/soil.ts#fieldCapacityMmForTexture` | yes | present | yes | WFPS chain |
| `engine/scheduler/index.ts#runScheduler` | yes | 662 | yes | Night tick |
| `engine/observe.ts#buildObservation` | yes | 5509 | yes | observation builder |
| `engine/observe-alerts.ts#fieldDecisionProjection` | yes | 3856 | yes | field status decision block |
| `engine/observe-alerts.ts#noticeEnablingTool` | yes | 5927 | yes | notice lookup |
| `engine/ledger.ts#postLedgerEntry` | yes | 150 | yes | all postings |
| `engine/scoring.ts#computeNav` | yes | 1141 | yes | scoring |
| `engine/state/invariants.ts#assertStateInvariants` | yes | 256 | yes | Night/validate |
| `engine/phenology.ts#stageForStandGdd` | yes | present | yes | stage progression |
| `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | present | yes | vernalization |
| `engine/phenology.ts#solarGddModifier` | yes | present | yes | GDD |
| `engine/soil.ts#coverFractionForField` | yes | present | yes | soil cover |

## Tool registrations verified

| Tool | File:line | order | domain | phase | readOnly |
|---|---|---|---|---|---|
| `plant_field` | `field-work.ts:255` | — | `field_work` | `*` | no |
| `get_seed_population_guide` | `w3-read-tools.ts:352` | 1.99 | `observe` | `*` | yes |
| `get_replant_advice` | `observability.ts:2892` | 1.95 | `observe` | `*` | yes |
| `get_field_status` | `observability.ts:504` | 1.5 | `observe` | `*` | yes |
| `get_soil_report` | `observe.ts:976` | 20 | `observe` | `*` | yes |
| `get_soil_status` (alias) | `observability.ts:2448` | — | `observe` | `*` | yes (forwards to `get_soil_report`) |
| `configure_machine` | `machinery-configure.ts:148` | 47.5 | `machinery` | `M/A/E` | no |

## Dispatch / schema boundary checks (source-verified)

| Check | Result |
|---|---|
| `plant_field` closed schema includes required alternatives (`fieldId|field_id`, `cropId|crop_id`, `seedUnits|seed_units`) | pass |
| `plant_field` declares depth/downforce/plate/meter/tender/tyre/weight/target/population/replant/traffic override | pass (declared) |
| `plant_field` declared `operator` alias | **fail** — absent, `additionalProperties:false` (F-SP-10) |
| `normalizeToolArgKeys` aliases snake → camel (`field_id`, `crop_id`, `seed_units`, `machine_id`, `operator_id`) | pass |
| `validateToolArgs` enforces declared schema + unsupported-arg policy | pass |
| Non-interactive Night blocks `plant_field` | pass (`dispatcher.ts:1296` `PHASE_NOT_ALLOWED`) |
| `availableToolsForState` domain gate (`field_work`, `observe`, `machinery`) | pass |

## End-to-end trace checkpoints (source-verified)

| Checkpoint | Verified |
|---|---|
| opening field carries two zones → zoned planting branch is the live path | yes (`scenario.ts:725-744`) |
| zoned `effectData` forwards establishment args | **no** (F-SP-04) |
| `plantingSeedbedFactor` caller count | 1 (whole-field) |
| `plateMeterEstablishmentFactor` / `compactionAfterPass` callers | whole-field completion only |
| zoned commit applies establishment factors | **no** (F-SP-04) |
| zoned commit wraps exceptions | **no** — rethrows into an unguarded scheduler loop (F-SP-07) |
| `replantZone` has an order-time feasibility pre-check | **no** (F-SP-07) |
| seed charge only on bound (active/reserved) order | yes |
| seed consumption idempotency keyed by work order | yes (`inputMarketSeedConsumption.workOrderIds`) |
| `get_replant_advice` reads zone stands | **no** (F-SP-05) |
| crusting applied on zoned quality | **no** (F-SP-06) |
| zone stands valued in NAV | yes (`realism/zone-nav.ts` → `computeNav`) |
| queued/proposed order valued | no (no stand until commit) |

## Method notes

- All claims above are **source-verified**. No `runtime-probed` claim is made.
- Prior report statements were treated as **historical** leads only; each finding was
  re-derived in this pass.
- No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified.
- `prompt_results/agent-readiness-v6/seedbed-plant-population-farmer/prior/` and `probes/`
  (none present) were left untouched.

---

## Post-remediation verification (2026-12-31)

All commands were run from the repository root with `timeout 180`.

### Focused tests

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-seedbed-plant-population-farmer.test.ts` | **pass** — 12 tests, 0 fail (F-SP-01..F-SP-12 regressions) |
| `bun test tests/unit/engine/crop-zones.test.ts` | pass — 14 tests |
| `bun test tests/unit/engine/zone-observability-contract.test.ts` | pass — 8 tests |
| `bun test tests/unit/engine/crop-zone-final-stand.test.ts` | pass — 3 tests |
| `bun test tests/scheduler-capacity.test.ts` | pass — 6 tests |
| `bun test tests/unit/engine/soil-amendments.test.ts` | pass — 8 tests |
| `bunx biome check --write <touched files>` | clean (warnings only, no errors) |

### Pre-existing failures observed (not caused by this remediation)

| Command | Result |
|---|---|
| `bun test tests/unit/engine/planting-establishment.test.ts` | 7 pass / 6 fail — stale expectations: mismatched plate/meter now hard-refuses, and the zoned response omits `seedSource` |
| `bun test tests/unit/tools/reference-drift.test.ts` | 0 pass / 3 fail — committed tool reference count drifted (543 vs 540) and `order_imagery` schema drift, both pre-existing |

### Implementation probes (fixed-seed, single-state)

- `bun /tmp/probe-seedbed2.ts` — zoned `plant_field` with planter tuning produced
  zone stands with `planterDepthIn: 5`, `downForcePsi: 100`, a tuned `yieldPotentialPerAcre`
  (20.097 vs 43.69 untuned baseline), and a response `seedCostCents` equal to the ledger
  seed debit (500000, not the 404800 provisional). A second call on the committed field
  returned `FIELD_OCCUPIED`.
- `bun /tmp/probe-replant.ts` — failed-zone replant on day 300 returned
  `VALIDATION_ERROR` / `NO_REPLANT_WINDOW` with `enablingTool: get_replant_advice`.
- `bun -e` schema probe — `plant_field` provider schema now exposes
  `operator`, `operatorId`, `operator_id`.

### Behaviour changed intentionally

- Zoned planting now refuses `PLATE_MISMATCH`, `METER_MISMATCH` and
  `TENDER_CLEANOUT_REQUIRED` (previously silently accepted).
- Zoned planting now applies the seedbed and setup establishment factors to zone yield
  potential (previously only whole-field).
- A zoned ticket with no plantable zone returns `FIELD_OCCUPIED` instead of charging seed.
- Zoned `seedCostCents` reports the posted amount (previously the provisional estimate).
- A trafficability block now names `get_field_status` and the `trafficOverride` recovery,
  and `fieldDecisionProjection` carries a `trafficabilityDecision` block.
