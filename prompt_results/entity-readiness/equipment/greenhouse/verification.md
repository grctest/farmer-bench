# Verification

Method for the 2026-12-29 re-derivation of the greenhouse entity audit.

## What was done

1. Read the required design docs (all non-test Markdown directly under
   `lat.md/`, plus `README.md` and `CHANGELOG.md`) focusing on
   `lat.md/crops.md#Greenhouse climate and IPM`,
   `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`,
   `lat.md/weather.md`, `lat.md/land-water.md`, `lat.md/finance.md`,
   `lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
   `lat.md/scheduler.md`, `lat.md/machinery-labor.md`,
   `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` and
   `lat.md/tool-plumbing.md`.
2. Traced the public surface from `TOOL_REGISTRY`
   (`src/farmbench/tools/registry.ts:889`) through
   `providerVisibleTools` (`:1006`), `availableToolsForState` (`:1092`),
   `validateToolArgs`/`normalizeToolArgKeys`
   (`src/farmbench/runner/tool-validation.ts`) and `invokeTool`
   (`src/farmbench/runner/dispatcher.ts`) to handlers, engine mutation,
   scheduler/Night, observation, ledger/NAV and invariants.
3. For each named helper, grepped every caller to distinguish live loops from
   helpers with no caller.

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | All findings and stage traces. |
| `committed-artifact` | `tests/unit/entity-readiness/equipment-greenhouse.test.ts` (GH-01…GH-12). |
| `runtime-probed` | None. No fixed-seed dispatcher probe was executed. |
| `historical` | None relied upon. |

No fixed seed was run. The seed recorded for a later probe is
`equipment-greenhouse` with the default ruleset and the standard 40-acre
opening scenario (`scenario.ts:704`), 365-day horizon.

## Source anchors checked

| Anchor | File present | Symbol present | Live caller |
|---|---|---|---|
| `enableGreenhouseClimate` | yes | yes | `manage_greenhouse action=enable` |
| `disableGreenhouseClimate` | yes | yes | `manage_greenhouse action=disable` |
| `setGreenhouseClimate` | yes | yes | `manage_greenhouse action=climate` |
| `advanceGreenhouseNight` | yes | yes | `labor-system.ts:576` (`runNightDomainPasses`) |
| `greenhouseDiseaseFactor` | yes | yes | `observe.ts:6132`, `greenhouseDiseaseFactorForDay` |
| `greenhouseDiseaseFactorForDay` | yes | yes | `greenhouse-climate.ts` settlement + `transplants.ts:528` |
| `greenhouseSettlementDiseaseFactor` | yes | yes | `agronomy.ts:1780`, `registry/greenhouse.ts` status |
| `greenhouseEnergyFactorForDay` | yes | yes | `advanceGreenhouseNight` energy bill |
| `greenhouseToolEntries` | yes | yes | `registry.ts:139` |
| `scoutGreenhouse` | yes | yes | `manage_greenhouse action=scout` |
| `releaseGreenhouseBeneficials` | yes | yes | `manage_greenhouse action=beneficials` |
| `serviceGreenhouseClimate` | yes | yes | `manage_greenhouse action=service` |
| `greenhouseAlerts` | yes | yes | `observe-views.ts:7631` + status |
| `fieldHasBeneficialTarget` | yes | yes | `greenhouseAlerts`, status `nextTool` |
| `PROTECTED_STRUCTURES` / `buildProtectedStructure` | yes | yes | `build_protected_structure` (`crop-animal-expansion.ts:206`) |
| `protectedYieldFactor` / `frostBufferC` / `protectedCoverShare` | yes | yes | `agronomy.ts:1908,2171`, `crop-completion-harvest.ts:907` |
| `protectedStructureConditionFactor` / `syncProtectedStructureConditions` | yes | yes | `advanceGreenhouseNight`, `advanceProtectedNight` |
| `clearProtectedStructureSeams` | yes | yes | `structures.ts` `sell_structure` |
| `raiseTransplants` / `useTransplantBatch` / `advanceTransplantNight` | yes | yes | `raise_transplants` / `plant_transplants` / night pass |
| `applyStructureWeatherDamage` | yes | yes | `events.ts:1189` |
| `protectAssetsFromFlood` | yes | yes | `registry/infrastructure.ts:1017` |
| `repairStructureToolEntries` | yes | yes | `TOOL_REGISTRY` (one entry) |
| `resaleValueAtCondition` / `structureResaleValueAtCondition` | yes | yes | `structures.ts:201` |
| `auctionSettlement` | yes | yes | `structures.ts:286`, `machinery-auction.ts` |
| `auctionRealisedGrossCents` | yes | yes | machine auction only (finding F-12) |
| `storageCapacityAvailable` | yes | yes | `storage.ts`, `crop-completion-harvest.ts:772` |
| `binEntryAllowed` | yes | yes | `drying.ts` bin-entry gate |
| `waterSystemStatus` | yes | yes | livestock water callers, not the greenhouse seam |
| `buildObservation` | yes | yes | `observe.ts:6117` field `greenhouse` block |
| `runTick` | yes | yes | `engine/tick.ts` |
| `postLedgerEntry` | yes | yes | `ledger.ts:150` |
| `scoreFarmRun` / `computeNav` | yes | yes | `scoring.ts` |
| `assertStateInvariants` / `assertGreenhouseState` | yes | yes | `invariants.ts:213`; `dispatcher.ts:1660`; `tick.ts:122` |

## Checks run

- `rg` caller sweeps for every named helper (no compile, no tests, no model
  provider).
- One read-only `bun run` of a scratch script to dump the provider-visible
  `manage_greenhouse` schema (no state mutation, no dispatcher invocation).
  Result: schema is generated from the fallback list, contains `action`,
  `mode`, `setpointC`, `targetHumidityPct`, `field_id`, `beneficial_id`,
  `beneficial`, `lot_id`, `verb`, plus inherited unrelated keys (finding
  F-11). `manage_greenhouse` appears once in `TOOL_REGISTRY`.

## Not verified

- Runtime end-to-end success of any handler (no fixed-seed dispatcher probe).
- A second-season repeatability run.
- Profitability (source-derived arithmetic only; see stage 12).


## Implementation verification (2026-01-02)

Commands run after the fixes (all scoped to the greenhouse seam):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-greenhouse.test.ts` | pass — 34 tests, 0 fail (includes new GH-13 F-01…F-11 regression tests and the updated GH-04 F-09 cadence test) |
| `bun test tests/unit/engine/greenhouse-climate.test.ts` | pass — 24 tests, 0 fail (cadence test updated for the allowed first scout) |
| `bun test tests/unit/engine/greenhouse-ipm-wiring.test.ts` | pass — 2 tests, 0 fail |
| `bun test tests/unit/tool-schema-parity.test.ts tests/unit/w3-schema.test.ts` | 11 pass, 1 fail — pre-existing unrelated failure `sell_spot.basis_cents_per_bu` (not a greenhouse tool; untouched by this work) |
| `bun test tests/unit/transplant-chill-settlement.test.ts` | blocked by a pre-existing module-eval cycle (`FLOWER_CUT_CREW_SIZE` before initialization in `scheduler/capacity.ts`) introduced by other shared-tree edits; not caused by the greenhouse changes |
| `bunx biome check --write src/farmbench/engine/greenhouse-climate.ts src/farmbench/tools/registry/greenhouse.ts tests/unit/entity-readiness/equipment-greenhouse.test.ts` | pass — formatted; remaining warnings are pre-existing lint warnings |
| `bunx lat check` | not completed (whole-repo check did not finish in the parallel-agent environment); `lat.md/crops.md` edits validated by inspection (all linked symbols exist) |
| Probe `/tmp/probe-gh.ts` (`repair_structure` on a storm-damaged greenhouse) | repair reached the cash settlement gate with no construct-order precondition — F-03 root cause resolved |

New/updated tests (`tests/unit/entity-readiness/equipment-greenhouse.test.ts`,
describe `GH-13 entity-readiness implementations`):

- F-01 zoned harvest applies the protected yield lift
- F-02 humid cover raises sticky-card pressure
- F-03 repair_structure restores a damaged cover without a construct order
- F-04 a heater fault removes the frost buffer on a heated cover
- F-05 changing mode keeps a stored humidity target
- F-06 owner hours are charged and under-cover release prices covered acres
- F-07 transplant bench scales with covered acres and refuses overflow
- F-08 status publishes the nightly energy rate
- F-11 manage_greenhouse advertises a closed schema

`lat.md/crops.md` "Greenhouse climate and IPM" updated for the zoned
settlement path, heater-fault frost buffer, sticky pressure sources, owner-hour
charges and transplant bench capacity.
