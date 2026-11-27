# Verification — honey farmer

## Probes executed

None. No fixed-seed dispatcher probe, `bun test`, full check chain or live model provider was run (no explicit operator authorization). Runtime behavior is **not re-probed**.

## Evidence classes

| Label | Use in this pack |
|---|---|
| source-verified | Current `src/` symbols and readable non-test `lat.md/` docs |
| committed-artifact | Published reference only as dated context |
| runtime-probed | Nothing |
| historical | Prior audit claims used only as leads |

## Symbol checks (source-verified present)

`createApiarySystem`/`updateColony`/`pollinationFactor`/`effectiveHives`/`requiredHivesPerAcre`/`resolveHoneyOversupply`/`deriveSplitReady`/`deriveWinterRisk` (`engine/bees.ts:574,667,534,394,252,263`); `assessHiveSiting`/`geographyForageFactor`/`bloomBonusForField`/`harvestCapacity`/`honeyGrade`/`extractionLabour` (`engine/apiary-quality.ts`); `APIARY_BLOOM_CALENDAR`/`CALIBRATED_APIARY` (`engine/calibrated-livestock.ts:264,296`); `apiaryToolEntries` (`tools/livestock/apiary.ts:41`); `beesToolEntries` (`tools/livestock/bees.ts:19`); `manageBees` (`tools/livestock/registry-livestock-bees.ts`); `manageApiaryContracts` (`registry-apiary-contracts.ts`); `harvestApiaryHoney` (`registry-apiary-harvest.ts:62`); `manageApiaryUpkeep`/`planHiveMove`/`parseHiveBriefing`/`upsertApiarySeam`/`requireStandPlan` (`registry-apiary-upkeep.ts`); `manageBeesExtraction`/`manageBeesGrade`/`manageBeesStanding` (`registry-livestock-bees-actions.ts`); `manageBeesStorage` (`registry-livestock-bees-storage.ts`); `apiarySaleBlocked`/`honeyLotHoldUntilTick` (`engine/food-safety.ts:516,384`); `marketsToolEntries` (`tools/registry/markets.ts:216`); `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:356`); `assertApiaryContracts` (`engine/state/invariants-livestock.ts:514`); `getBuyerStanding` (`engine/buyer-standing.ts:81`); `buildObservation` (`engine/observe.ts:2280`); `postLedgerEntry` (`engine/ledger.ts:141`); `scoreFarmRun` (`engine/scoring.ts:968`).

Duplicate-registration check: only one tool named `manage_bees` found (`tools/livestock/apiary.ts:41`); `bees.ts` registers only `get_bee_treatment_guard`.

Live callers confirmed: `effectiveHives`/`requiredHivesPerAcre` from `tools/registry/observability.ts:670–716` and `engine/crop-completion.ts:2129`; `apiarySaleBlocked` from `markets.ts:727`, `market-channels.ts:731`, `community.ts:336`, `registry-livestock-sales.ts:419`; `honeyLotHoldUntilTick` from `registry-apiary-harvest.ts:256` and `bees.ts:57`.

No stale or absent cited symbol was found.

## Filesystem limitation

`lat.md/navigation.md` returned `Input/output error` and was not used. A stable research mirror of `src/farmbench` was used for reads; heavily cited originals matched workspace sizes. Citations use workspace paths.

## Design-doc coverage

Read every readable non-test Markdown file directly under `lat.md/`, focusing on `livestock.md`, `enterprise-economics.md`, `livestock-systems.md`, `environmental-systems.md`, `weather.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `events-markets.md`, `marketing-channels.md`, `compliance-trade.md`, `finance.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, tests and cache were excluded.

## Non-modification

No source, test, catalog, configuration, golden/reference or `lat.md/` file was modified. Deliverables exist only in `prompt_results/agent-readiness-v6/honey-farmer/`.
