# Verification and limits — tile drainage system

## Checked (source-first)

- Design docs: all non-test Markdown directly under `lat.md/` (focus: `land-water.md`, `catalog-domains.md`, `weather.md`, `crops.md`, `information-programs.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not used to establish status.
- Engine: `src/farmbench/engine/tile-drainage.ts` (defaults, bounds, validation, install, drainage, WFPS/trafficability gates, decay, maintenance, blowout/repair, waterway, `drainageNightEffects`), `agronomy-field-weather.ts#blowoutProbabilityForField#settleFieldWeatherAndSoil`, `agronomy.ts#createAgronomySystem` (tileReopensField / drainedWaterloggingFactor / waterway sediment / etWaterQuality), `soil.ts#updateSoilWithFlux#slopePctForField#coverFractionForField#waterStress`, `automation.ts#advanceDrainageNight#runNightAutomations`, `scheduler/index.ts#runScheduler`, `tick.ts#runTick`, `water-rights.ts` (catalog-selection consumers, feasibility/codes, setback, budget view, frost/winterisation/burst, settlement posting, `frostGuardActiveOn`), `water-operations.ts#advanceWaterOpsNight`, `variable-irrigation.ts`, `sensor-irrigation.ts`, `calibrated-weather.ts#majorFloodTrafficabilityDays#majorFloodDurationTicks`, `events.ts#armCatalogEvent`, `crop-interventions.ts#applyTileRepairCompletion`, `coop-system.ts#contractorTileInstallEffect`, `scoring.ts#computeNav#computeDetailedNav` (no tile bucket), `state/invariants.ts` and `state/invariants-extra.ts`.
- Tools: `field-work.ts#install_tile#irrigate_field#winterise_irrigation#inspect_pivot`, `infrastructure.ts#get_drainage_status#repair_tile`, `water.ts#get_water_status`, `water-operations.ts#manage_water_ops`, `crop-animal-expansion.ts#set_variable_irrigation#schedule_irrigation`, `observability.ts#get_field_status`, `registry.ts#TOOL_REGISTRY#TOOL_BY_NAME#providerVisibleTools#availableToolsForState#exportToolSchemas`, `field-work-irrigation-gates.ts#assertIrrigationOrderGates`, `tool-codes.ts`, `enabling-tool-aliases.ts`, `input-schema-fallbacks.ts#ENV_TOOL_NAME_ALIASES`, `livestock.ts#manage_water`.
- Catalog: `src/farmbench/catalog/water.ts#loadWaterCatalog#parseWaterCatalog#waterSourceById#waterSourceReliableFlowLpm#waterSourceDroughtAvailability#waterSourceCostCents#waterSourceDailyCapacityLpm#selectWaterSource` and `src/farmbench/catalog/data/water/water.json` (two sources: `domestic_well`, `river_surface_right`).
- Observation/ledger: `observe.ts#buildObservation` water-budget projection, `observe-alerts.ts` winterisation/burst/redirect hints, `ledger.ts#postLedgerEntry#accountBalanceCents`.
- Every named helper in the prompt was grep-checked for live callers inside `src/farmbench` (excluding tests). Helper callers are listed in each stage document.
- No repository file outside `prompt_results/entity-readiness/water/tile-drainage-system/` was written. No source, test, catalog, config or `lat.md/` file was modified.

## Not run

- No `bun test`, test harness, check chain, build or CI command (operator forbids tests).
- No live model/provider/LLM API call.
- No fixed-seed dispatcher probe (no explicit operator authorization). Runtime behavior is **not re-probed**. Persona record adopted for source reasoning only: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon (second season considered for persistence).
- No committed artifact was used to prove current runtime behavior.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims, all six findings, all three resolved items |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prior report TD-01..TD-05 and its "resolved" caveats (cross-checked against current source only) |

## Confidence

- **High** on TD-01 (no tile field/producer in `scoring.ts`; install debits a ledger account NAV never reads), TD-02 (unguarded winterisation loop at `observe-alerts.ts:1275`), TD-05 (fixed `DEFAULT_TILE_SYSTEM`, unreachable `ignoredArgs` branch, design keys absent from the fallback/dispatch schema), TD-06 (`manage_water` resolves to the livestock tool).
- **Medium** on TD-03 (writer found on repair completion; no reader found anywhere in `src/farmbench`), TD-04 (Night posting and cash recompute read line by line; downstream finance sweep inferred from `finance-night.md` and `lending-night.ts`, not probed).
- **Not verifiable**: economics/profitability of one tile system, terminal-state reachability for a seeded 365-day run, and any dispatcher success path.
