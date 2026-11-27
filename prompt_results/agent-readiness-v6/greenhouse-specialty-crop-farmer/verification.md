# Verification — greenhouse / protected high-value crop farmer

## Probes executed

None. No fixed-seed dispatcher probe, `bun test`, full check chain or live model provider was run (no explicit operator authorization). Runtime behavior is **not re-probed**.

## Evidence classes

| Label | Use in this pack |
|---|---|
| source-verified | Current `src/` symbols and readable non-test `lat.md/` docs |
| committed-artifact | Published reference only as dated context (`README.md:3–5`) |
| runtime-probed | Nothing |
| historical | Prior audit claims used only as leads |

## Symbol checks (source-verified present)

`enableGreenhouseClimate` (`engine/greenhouse-climate.ts:90`), `setGreenhouseClimate` (`:148`), `advanceGreenhouseNight` (`:313`), `scoutGreenhouse`, `greenhouseDiseaseFactor` (`:196`), `greenhouseDiseaseFactorForDay` (`:215`), `greenhouseToolEntries` (`tools/registry/greenhouse.ts:38`), `buildProtectedStructure` (`engine/protected-cultivation.ts:209`), `advanceProtectedNight` (`:289`), `protectedYieldFactor` (`:126`), `frostBufferC` (`:92`), `cropAnimalExpansionToolEntries` (`tools/registry/crop-animal-expansion.ts:63`), `raiseTransplants`/`useTransplantBatch` (`engine/transplants.ts`), `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts:494`), `applyCropWorkOrderCompletion` (`engine/crop-completion.ts:2633`), `buildPostharvestLine` (`engine/postharvest.ts:320`), `processHarvestLot` (`:397`), `settledLotPriceCents` (`engine/market-sale-paths.ts:205`), `marketChannelsToolEntries` (`tools/registry/market-channels.ts:137`), `specialtyMarketToolEntries` (`tools/registry/markets-specialty.ts:396`), `assertGreenhouseState` (`engine/state/invariants-extra.ts:1006`), `buildObservation` (`engine/observe.ts:2280`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` (`engine/scoring.ts:968`), `createLaborSystem` (`engine/labor-system.ts:719`).

Live callers confirmed: `advanceGreenhouseNight` from `labor-system.ts:698`; `advanceProtectedNight` from `automation.ts:634` → `runNightAutomations` → `runScheduler` (`scheduler/index.ts:1858`); `useTransplantBatch` from `createPlantingWorkOrder`; `frostBufferC`/`protectedYieldFactor` from `agronomy.ts:1274,1349`; `settledLotPriceCents` from specialty/market handlers.

Stale-citation finding GRH-02 records that the prompt's cited owner (`createLaborSystem`) is not the current caller for `advanceProtectedNight`; the symbol itself is present and live via the scheduler automations path. No stale or absent cited symbol beyond this ownership drift was found.

## Filesystem limitation

`lat.md/navigation.md` returned `Input/output error` and was not used. A stable research mirror of `src/farmbench` was used for reads; heavily cited originals matched workspace sizes. Citations use workspace paths.

## Design-doc coverage

Read every readable non-test Markdown file directly under `lat.md/`, focusing on `crops.md`, `crop-operations.md`, `precision-agronomy.md`, `compliance-trade.md`, `marketing-channels.md`, `weather.md`, `environmental-systems.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `v6-remediation.md`, plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, tests and cache were excluded.

## Non-modification

No source, test, catalog, configuration, golden/reference or `lat.md/` file was modified. Deliverables exist only in `prompt_results/agent-readiness-v6/greenhouse-specialty-crop-farmer/`.
