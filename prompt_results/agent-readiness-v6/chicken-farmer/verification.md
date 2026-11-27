# Verification — chicken farmer

## Probes executed

None. No fixed-seed public-dispatcher probe, no `bun test`, no full check chain, and no live model provider were run. No explicit operator authorization for a runtime probe was present, so all runtime behavior is marked **not re-probed**. Every source-derived arithmetic claim (e.g. 21-day incubation + 126-day pullet rearing < 365 days) is labelled **source-verified arithmetic**, not runtime success.

## Evidence classes used

| Label | Meaning | Used for |
|---|---|---|
| source-verified | Read directly from current `src/` and non-test `lat.md/` docs | All stage traces and findings |
| committed-artifact | Dated persisted artifact | Published scripted-year reference (`README.md:3–5`, `docs/reference/scripted-year-baseline.json`) |
| runtime-probed | A tool call was executed against a real dispatcher session | Nothing in this pack |
| historical | Prior audit report used only as a lead | Design-doc references to earlier sweeps; not treated as current evidence |

## Symbol existence checks (source-verified)

Present and exported at the cited locations: `poultryToolEntries` (`tools/registry/poultry.ts:23`), `registerPoultryCycle` (`engine/poultry.ts:106`), `advanceHatcheryNight` (`:199`), `advanceLayerProgramNight` (`:477`), `layerProductionFactor` (`:446`), `INCUBATION_DAYS`/`PULLET_REARING_DAYS`/`BROILER_GROWOUT_DAYS` (`:23–25`), `SPECIES_LIFECYCLE_BASELINES` (`engine/calibrated-livestock.ts:43`), `reserveCoverageDays` (`livestock-reserves.ts:272`), `dailyMortality` (`:194`), `checkHousingCapacity` (`engine/housing.ts:500`), `manageLivestock` (`tools/livestock/registry-livestock.ts:157`), `buyLivestock` (`registry-livestock-sales.ts:1403`), `animalCareToolEntries` (`tools/registry/animal-care.ts:1900`), `speciesHusbandryToolEntries` (`tools/registry/species-husbandry.ts:17`), `predationToolEntries` (`tools/registry/predation.ts:23`), `sellLivestockProduct` (`registry-livestock-sales.ts:356`), `speciesForLivestockProduct` (`:104`), `marketsToolEntries` (`tools/registry/markets.ts:216`), `livestockSaleGate` (`engine/livestock-sale-gate.ts:274`), `assertPoultryState`/`assertPredationState` (`engine/state/invariants-livestock.ts:250,181`), `buildObservation` (`engine/observe.ts:2280`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` (`engine/scoring.ts:968`), and `createLaborSystem` (`engine/labor-system.ts:719`).

Live callers confirmed by symbol search: `advanceHatcheryNight` and `advanceLayerProgramNight` called from `engine/labor-system.ts:694–695`; `layerProductionFactor` called from `engine/livestock-tick-helpers.ts:353` and `engine/species-husbandry.ts:242`; `livestockSaleGate` called by sales handlers.

No stale or absent cited symbol was found in this persona's source set. Where a cited capability is an action rather than a standalone tool, that is recorded in the relevant stage.

## Filesystem limitation

`lat.md/navigation.md` could not be opened: `FileSystem.open/stat` and `cat` returned `Input/output error`. Its content was not used as evidence. A research mirror of `src/farmbench` was used for stable reads; file sizes were checked against the workspace originals for the files most heavily cited (`insurance-engine.ts`, `poultry.ts`, `registry.ts`, `observe.ts`) and matched. All line numbers cited in this pack refer to the workspace `src/farmbench/...` layout.

## Design-doc coverage

Read: every non-test Markdown file directly under `lat.md/` that was readable, with focused reads of `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md` (unreadable), `lat.md/v6-remediation.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read. `lat.md/tests/**` and `lat.md/.cache/**` were not read.

## Non-modification

No source, test, catalog, configuration, golden/reference artifact or `lat.md/` file was modified. Deliverables were written only to `prompt_results/agent-readiness-v6/chicken-farmer/`.
