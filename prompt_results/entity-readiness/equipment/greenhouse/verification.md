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
