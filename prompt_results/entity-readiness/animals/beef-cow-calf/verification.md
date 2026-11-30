# Verification — beef cow-calf (current-source re-audit, 2026-11-28)

Seed/ruleset/scenario/horizon: not pinned; no fixed-seed dispatcher probe authorized → runtime **not re-probed**. All conclusions **source-verified**; `bun test`, `lat check` and the check chain were not run.

Method: `TOOL_REGISTRY` → provider/schema surface → `availableToolsForState` → `invokeTool` → handler → engine mutation → Night tick → observation → ledger/scoring → invariants; caller search for each named helper.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `beef_cow_calf` 6–40 @ 150,000¢ | source-verified | `animals.json`, `registry-livestock-sales.ts:1316,1333` | pass |
| Housing caps + grazing rotation live | source-verified | `livestock-constants.ts:52`, `grazing.ts`, `registry/housing.ts` | pass |
| Hay+mineral ration / substitutes | source-verified | `livestock-ration.ts:68-72`, `:194,380` | pass |
| Breeding gate 450 d/BCS 2.5, gestation 283 d | source-verified | `livestock-breeding.ts:36-45,233-280`, `livestock-tick.ts:706` | pass |
| THI→conception penalty | source-verified gap | `livestock-breeding.ts:317-328` (no temperature input) | C-F1 |
| Colostrum 2-day window | source-verified | `livestock-nutrition.ts:28,406` | pass |
| EPD genetics | source-verified | `livestock-genetics.ts#selectionIndex:237`, `#inbreedingCoefficient:258`, `genetics.json:42-50` | pass |
| Growth 35/250/550/650, 540 d | source-verified | `livestock-growth.ts:99-110` | pass |
| Cull quote exposed | source-verified (now-fixed) | `tools/registry/quotes.ts:409-440`, `registry-livestock.ts:2079` | resolved (C-F4 calf half remains) |
| Dystocia / in-run calving / manure split | source-verified limit | no paired seeded probe | C-F2/C-F3/C-F5 |
| Ledger/NAV/invariants | source-verified | `ledger.ts`, `scoring.ts#computeNav:757`, `invariants.ts` | pass (source) |

## What source cannot prove

Dispatcher reachability, a seeded in-run calving, dystocia outcome difference, or herd profitability. Committed artifacts are dated evidence only.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
