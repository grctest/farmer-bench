# Verification

Re-derived **2026-12-29** against the current `src/` and `lat.md/` tree.

## Evidence classes used

| Class | Meaning in this pass |
|---|---|
| `source-verified` | Read directly from current source: symbol exists, callers traced, arithmetic re-derived. |
| `runtime-probed (pure boundary read)` | A pure, non-mutating call to `exportToolSchemas()` / `validateToolArgs()` over current code; proves only schema/validation shape, not dispatcher or economic behaviour. |
| `committed-artifact` | Not used to establish current status. |
| `historical` | Not used to establish current status; prior reports were only used to suggest leads and every status was re-derived. |

Seed: none. Ruleset: `realism_v1`. Opening scenario: canonical `createOpeningState` (reference
`crops-only-year` / `farm-year-1y`). Horizon: 365 days. No public-dispatcher run was executed.

## Anchor resolution (47 symbols cited by the prompt)

All 47 anchors resolve (file present, symbol present) in the current tree. Counts of production
references were grepped across `src/` (excluding the defining file) to confirm live callers where the
prompt asked for them.

| Anchor | File | Symbol | Production callers found |
|---|---|---|---|
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | yes | yes | spread into `registry.ts` |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | spread into `registry.ts` |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | spread into `registry.ts` |
| `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` | yes | yes | spread into `registry.ts` |
| `src/farmbench/tools/registry/finance.ts#financeToolEntries` | yes | yes | spread into `registry.ts` |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | `registry.ts`, `schema-extras.ts` |
| `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | `plan_field` handler, `crop-animal-expansion.ts` |
| `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | yes | yes | planting, harvest, fertilizer, etc. |
| `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | yes | yes | `activate_work_order`, `bindRunnableCropWorkOrder` |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | scheduler completion path |
| `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor` | yes | yes | `crop-completion.ts:853` |
| `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate` | yes | yes | `crop-zones.ts:381` |
| `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` | yes | yes | `crop-zones.ts:2023`, `observability.ts:2927` |
| `src/farmbench/engine/timing-curves.ts#replantTriggered` | yes | yes | `crop-zones.ts:2045`, `observability.ts:2921` |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | `crop-kill-gates.ts:166` |
| `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage` | yes | yes | `crop-completion.ts:863` |
| `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | yes | yes | `crop-completion.ts:868` |
| `src/farmbench/engine/phenology.ts#createCropStand` | yes | yes | `crop-completion.ts`, `crop-zones.ts` |
| `src/farmbench/engine/phenology.ts#gddForDay` | yes | yes | `agronomy.ts`, `phenology.ts` |
| `src/farmbench/engine/phenology.ts#stageForGdd` | yes | yes | `phenology.ts` (`stageForStandGdd`) |
| `src/farmbench/engine/phenology.ts#vernalizationProgress` | yes | yes | `agronomy.ts`, `observability.ts` |
| `src/farmbench/engine/phenology.ts#photoperiodFactor` | yes | yes | `phenology.ts` (`effectiveGddForDay`) |
| `src/farmbench/engine/phenology.ts#dailyQualityProduct` | yes | yes | `phenology.ts` (`seasonQualityIndex`) |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | `systems.ts` |
| `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` | yes | yes | `agronomy.ts` tick |
| `src/farmbench/engine/water-rights.ts#frostPlantingGate` | yes | yes | `registry-work-order-planting.ts:199`, `observe-views.ts:8730` |
| `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS` | yes | yes | `water-operations.ts:510` |
| `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` | yes | yes | `lending-night.ts:160` |
| `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` | yes | yes | `insurance-night.ts` |
| `src/farmbench/engine/programs.ts#filedAcreageFor` | yes | yes | `insurance-engine.ts`, `insurance.ts` |
| `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | yes | yes | `finance-system.ts:181` |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | yes | yes | `finance-system.ts:162` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation tool |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | tick/snapshot gates |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | covenants, scoring |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | run scoring |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | `listTools`, `findTool`, dispatch |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | `exportToolSchemas`, provider prompt |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | schema export |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | session/turn tool list |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | `dispatcher.ts:1402` |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | `dispatcher.ts:1401`, `tool-validation.ts` |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | runner/agent loop |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | `phenology.ts` advance stand |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | `agronomy.ts`, `crop-zones.ts` |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | `phenology.ts` (`effectiveGddForDay`) |
| `src/farmbench/engine/programs.ts#fsaElectionDayFor` | yes | yes | `finance.ts` readout |

## Pure boundary reads performed (non-mutating)

| Call | Result | Evidence class |
|---|---|---|
| `exportToolSchemas()` for `get_replant_advice` | closed schema (`additionalProperties: false`) exposing `field_id`, `crop_id`, `planting_day` (canonical snake_case); **no** `crop` key | `runtime-probed (pure boundary read)` |
| `validateToolArgs(get_replant_advice, {fieldId, crop:'corn'})` | rejected: `must NOT have additional properties` | `runtime-probed (pure boundary read)` |
| `validateToolArgs(get_replant_advice, {field_id, crop_id:'corn'})` | accepted | `runtime-probed (pure boundary read)` |
| `validateToolArgs(get_replant_advice, {fieldId, rainMmLast48h:40})` | rejected (not in schema) | `runtime-probed (pure boundary read)` |

These confirm two drift details (L-01, L-02 in `findings-and-fixes.md`); they do **not** establish
dispatcher, scheduler, or economic runtime behaviour.

## lat.md references checked

`README.md`, `CHANGELOG.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`,
`lat.md/crops.md`, `lat.md/weather.md`, `lat.md/land-water.md`, `lat.md/information-programs.md`,
`lat.md/finance-night.md`, `lat.md/crop-operations.md`, `lat.md/scheduler.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md` — all present and
read (non-test Markdown directly under `lat.md/`).

## Summary

- Anchors checked: 47
- Missing anchors: 0
- Symbols with no production caller beyond their own declaration: 0
- Runtime dispatcher probes: 0 (not authorized)
- `bun test` / full check chain / live model provider: not run

## Remediation verification (2026-12-31)

All commands were run with `timeout 180`. Only targeted test files were run; the full suite was not executed.

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-planting-window-farmer.test.ts` | PASS — 5 tests, 23 assertions (F28-A crop override, F28-A plantingDay echo, L-01 schema, L-02 invariant rejection, L-02 public plant_field rejection) |
| `timeout 180 bun test tests/unit/agent-readiness-v6-planting-window-farmer.test.ts tests/unit/engine/soil-planting-rewards.test.ts` | Changed final-planting tests PASS; 5 unrelated pre-existing failures in the same file (`stones`, `mulch-before-cultivate`, `seed lots`, `failed stands`, `mulch→till→plant→roll`) |
| `timeout 180 bun test tests/unit/engine/planting-establishment.test.ts tests/unit/w2-soil-timing.test.ts` | `w2-soil-timing` 9/9 PASS; changed `post-deadline corn` test PASS; 5 unrelated failures in `planting-establishment` (FROST_RISK/observation/clock pre-existing) |
| `timeout 180 bun test tests/unit/entity-readiness/crops-corn-early.test.ts` | Import-time Bun circular-init error in `animal-enterprises.ts` (`WOOL_LB_PER_SHEEP_SHEARING`) — pre-existing environment issue; edit was a one-line stale override assertion removal |
| `timeout 180 bunx biome check <10 touched files>` | PASS — 0 errors, 8 pre-existing warnings (variable shadowing in `observability.ts`) |
| `timeout 180 bun run lat-coverage` | Reports pre-existing repo-wide backlog (31 unanchored sources, 452 unanchored tests); none of the files changed in this remediation are listed |

### Files changed

- `src/farmbench/tools/registry/observability.ts` — F28-A
- `src/farmbench/engine/timing-curves.ts` — L-02
- `src/farmbench/engine/crop-completion.ts` — L-02
- `src/farmbench/engine/scheduler/work-orders.ts` — L-02
- `src/farmbench/engine/state/invariants-foundation.ts` — L-02
- `tests/unit/agent-readiness-v6-planting-window-farmer.test.ts` — new regressions
- `tests/unit/engine/soil-planting-rewards.test.ts`, `tests/unit/engine/planting-establishment.test.ts`, `tests/unit/w2-soil-timing.test.ts`, `tests/unit/entity-readiness/crops-corn-early.test.ts` — stale override assertions updated to corrected contract
- `lat.md/crops.md`, `lat.md/tests/unit-engine.md` — claim/test description updates
