# Verification record — `rabbit` (Rabbits)

## Execution limits honoured

- No `bun test`, no full `bun run check` chain, no dispatcher probe, no live model provider. Runtime **not re-probed**; no runtime success claimed.
- Design docs: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read directly; `lat search` unavailable, direct reads used.
- Source-first; prior audits not used for status. No files outside `entity-readiness/wildlife/rabbit/` created or modified.

## Persona / frame

- Fixed seed **1001** (analytical only). Ruleset `standard`. Opening canonical (`F-001`, 40 acres, 10,000,000¢). Horizon 365 days; second season analysed for persistence only.
- Evidence classes: **source-verified** (grep/read), **committed-artifact** (dated docs only), **historical** (none as proof), **runtime-probed** (none).

## Symbol verification (grep)

| Citation | Result | Verified location |
|---|---|---|
| `WILDLIFE_PROFILES` | present | grep over `src/farmbench/**/*.ts` |
| `WILDLIFE_CONTROLS` | present | grep over `src/farmbench/**/*.ts` |
| `WILDLIFE_IDS` | present | grep over `src/farmbench/**/*.ts` |
| `MAX_WILDLIFE_CONTROLS_PER_FIELD` | present | grep over `src/farmbench/**/*.ts` |
| `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` | present | grep over `src/farmbench/**/*.ts` |
| `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` | present | grep over `src/farmbench/**/*.ts` |
| `MAX_WILDLIFE_DAMAGE_SHARE` | present | grep over `src/farmbench/**/*.ts` |
| `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | present | grep over `src/farmbench/**/*.ts` |
| `isWildlifeId` | present | grep over `src/farmbench/**/*.ts` |
| `isWildlifeControlId` | present | grep over `src/farmbench/**/*.ts` |
| `wildlifePressure` | present | grep over `src/farmbench/**/*.ts` |
| `wildlifeObservation` | present | grep over `src/farmbench/**/*.ts` |
| `controlEfficacy` | present | grep over `src/farmbench/**/*.ts` |
| `wildlifeTreatmentDecision` | present | grep over `src/farmbench/**/*.ts` |
| `wildlifeControlSuppressionForSpecies` | present | grep over `src/farmbench/**/*.ts` |
| `wildlifeFieldFactor` | present | grep over `src/farmbench/**/*.ts` |
| `freshWildlifeObservation` | present | grep over `src/farmbench/**/*.ts` |
| `observedWildlifePressure` | present | grep over `src/farmbench/**/*.ts` |
| `observedWildlifePressureStatus` | present | grep over `src/farmbench/**/*.ts` |
| `wildlifeCropDamageComplaint` | present | grep over `src/farmbench/**/*.ts` |
| `installWildlifeControl` | present | grep over `src/farmbench/**/*.ts` |
| `recordWildlifeObservation` | present | grep over `src/farmbench/**/*.ts` |
| `wildlifeAlerts` | present | grep over `src/farmbench/**/*.ts` |
| `wildlifeToolEntries` | present | grep over `src/farmbench/**/*.ts` |
| `TOOL_REGISTRY` | present | grep over `src/farmbench/**/*.ts` |
| `providerVisibleTools` | present | grep over `src/farmbench/**/*.ts` |
| `exportToolSchemas` | present | grep over `src/farmbench/**/*.ts` |
| `availableToolsForState` | present | grep over `src/farmbench/**/*.ts` |
| `validateToolArgs` | present | grep over `src/farmbench/**/*.ts` |
| `normalizeToolArgKeys` | present | grep over `src/farmbench/**/*.ts` |
| `invokeTool` | present | grep over `src/farmbench/**/*.ts` |
| `invokeToolCore` | present | grep over `src/farmbench/**/*.ts` |
| `runTick` | present | grep over `src/farmbench/**/*.ts` |
| `createAgronomySystem` | present | grep over `src/farmbench/**/*.ts` |
| `fieldPestQuality` | present | grep over `src/farmbench/**/*.ts` |
| `advanceFieldCrop` | present | grep over `src/farmbench/**/*.ts` |
| `dailyQualityProduct` | present | grep over `src/farmbench/**/*.ts` |
| `seasonQualityIndex` | present | grep over `src/farmbench/**/*.ts` |
| `biologicalYield` | present | grep over `src/farmbench/**/*.ts` |
| `harvestedYield` | present | grep over `src/farmbench/**/*.ts` |
| `postLedgerEntry` | present | grep over `src/farmbench/**/*.ts` |
| `accountBalanceCents` | present | grep over `src/farmbench/**/*.ts` |
| `assertStateInvariants` | present | grep over `src/farmbench/**/*.ts` |
| `assertCropAnimalCareState` | present | grep over `src/farmbench/**/*.ts` |
| `buildObservation` | present | grep over `src/farmbench/**/*.ts` |
| `buildObservationContext` | present | grep over `src/farmbench/**/*.ts` |
| `wildlifeCropDamageNightSignals` | present | grep over `src/farmbench/**/*.ts` |
| `RNG_STREAMS` | present | grep over `src/farmbench/**/*.ts` |
| `uniform` | present | grep over `src/farmbench/**/*.ts` |
| `rngPhaseCoordinate` | present | grep over `src/farmbench/**/*.ts` |
| `economicThresholdPressure` | present | grep over `src/farmbench/**/*.ts` |
| `scoutingCostCents` | present | grep over `src/farmbench/**/*.ts` |
| `validateRegisteredToolReference` | present | grep over `src/farmbench/**/*.ts` |

## Tool names verified

| Tool | Result | Location |
|---|---|---|
| `scout_wildlife` | present | `tools/registry/wildlife.ts#wildlifeToolEntries` |
| `install_wildlife_control` | present | `tools/registry/wildlife.ts#wildlifeToolEntries` |
| `get_wildlife_status` | present | `tools/registry/wildlife.ts#wildlifeToolEntries` |

## Absent or misleading citations

- No cited symbol from the prompt is absent from current `src/`; all were found and read in context.
- `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` claims damage freshness but `wildlifeFieldFactor` never reads observations (F-02) — retained as finding.
- `wildlifeControlSuppressionForSpecies` returns remaining damage, not suppression (F-05).
- `MAX_WILDLIFE_DAMAGE_SHARE = 0.4` cannot bind under published damage rates (F-06).
- "Active days" are days-since-planting, not run-day bounds (F-04).

## Trace coverage

- Each stage documents tool/schema, registration/availability, dispatcher validation/normalization/idempotency, handler, engine mutation, scheduler/Night, state/invariants, observation/alert, ledger/NAV, exact symbols and evidence class.
- Caller searches: `wildlifeFieldFactor` called by `agronomy.ts:1066`; `wildlifeAlerts` by `observe-views.ts:2790`; `wildlifeCropDamageComplaint` by `community.ts:805` and `wildlife.ts:619`; `economicThresholdPressure` by `wildlife.ts:271,339`; `buildObservationContext#wildlife` has no downstream projection (F-01).

## Non-claims

- No runtime success, profitable `rabbit` season or terminal-state completion is claimed. Source arithmetic only establishes defects, missing gates or structural impossibility.
- Committed artifacts contain no `rabbit`-specific profitability evidence.

## Output scope

- Only this folder was written. `src/`, `tests/`, catalogs, config and `lat.md/` were not modified.
