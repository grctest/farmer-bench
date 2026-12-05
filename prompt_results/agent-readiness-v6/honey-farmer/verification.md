# Verification — honey farmer

**Method:** manual source audit only (`read`/`grep`/`glob`; `lat_search` no results). **No bash/tests/lint/`lat check`/providers; runtime not probed.** Writes only under this folder.

## lat.md coverage
Read fully: `livestock.md` (Apiary, Shared gates, Winter/storage, Booking-fee, Owner load), `tool-plumbing.md` (Bees/Apiary upkeep §§), `tools.md`, `finance.md` (Ledger/Night). Headings+sections: `enterprise-economics.md` (Apiary quality/Chains headings), `livestock-systems.md` (Disease/Welfare/Housing/Movement headings), `environmental-systems.md`, `weather.md`, `tool-catalog.md` (Field and animals), `tool-domains.md` (Bee actions/Schema/Normalization headings), `events-markets.md`, `marketing-channels.md`, `compliance-trade.md` (Food safety/Chain audit headings). `README.md`/`CHANGELOG.md` read. Prompt-named `agent-readiness.md` etc. absent (SOLO-V6-06).

## Symbols verified with live callers
`createApiarySystem/updateColony/pollinationFactor/effectiveHives/requiredHivesPerAcre/resolveHoneyOversupply/deriveSplitReady/deriveWinterRisk/colonyWaterHaulCostCents` `engine/bees.ts:968,415,687,780,647,504,333,344,150`; `assessHiveSiting/geographyForageFactor/bloomBonusForField/harvestCapacity/honeyGrade/extractionLabour/driftExposureForPlacement` `apiary-quality.ts:713,515,813,876,126,181,777`; `APIARY_BLOOM_CALENDAR/CALIBRATED_APIARY` `calibrated-livestock.ts`; `apiaryToolEntries` `tools/livestock/apiary.ts:42` (sole manage_bees), `beesToolEntries` `bees.ts:19` (guard only); `manageBees` `registry-livestock-bees.ts:355`, `manageApiaryContracts` `registry-apiary-contracts.ts:222`, `harvestApiaryHoney` `registry-apiary-harvest.ts:62`, `manageApiaryUpkeep/planHiveMove/parseHiveBriefing/upsertApiarySeam/requireStandPlan` `registry-apiary-upkeep.ts`; `manageBeesExtraction/manageBeesGrade/manageBeesStanding` `registry-livestock-bees-actions.ts:1416,1371,1657`; `manageBeesStorage` `registry-livestock-bees-storage.ts` (re-export `:1572`); `apiarySaleBlocked/honeyLotHoldUntilTick` `food-safety.ts` (callers: guard, markets, harvest, residue lab); `marketsToolEntries` sell_product `registry/markets.ts:728`; `sellLivestockProduct` `registry-livestock-sales.ts`; `assertApiaryContracts` `invariants-livestock.ts`; `buildObservation` `observe.ts`; `postLedgerEntry` `ledger.ts:147`; `scoreFarmRun` `scoring.ts:1033`.

## Historical leads
HNY-02 partial (label yes, Evening gate no). HNY-04 verified. HNY-05 source-present at settlement, not handler-annotated. HNY-03 action aliases verified dispatching; residual = HNY-V6-05 persistence. HNY-01 still open.

## Not verified
Runtime colony tick/harvest/sale over 365d, second cycle, oversupply cash effect, schema parity for `manage_bees` (no hand-written inputSchema in `apiary.ts:42-55`; generated fallback per `registry.ts:599-621` — parity tests not run), invariant behaviour of mutated CAPACITY_EXCEEDED harvest beyond dispatcher commit reading.
