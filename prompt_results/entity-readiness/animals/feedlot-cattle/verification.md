# Verification — feedlot cattle (current-source re-audit, 2026-11-28)

Seed/ruleset/scenario/horizon: not pinned; no fixed-seed dispatcher probe authorized → runtime **not re-probed**. All conclusions **source-verified**; `bun test`, `lat check` and the check chain were not run.

Source arithmetic: `cattlePhaseForAgeDays` starter ≤90 d, grower ≤365 d, finisher >365 d (`livestock-ration.ts:129-136`); a 180-day finish starting near 380 kg sits mostly in starter/grower, so the phase-gain seam matters.

Method: registry/provider surface → `availableToolsForState` → `invokeTool` → handler → engine mutation → Night tick → observation → ledger/scoring → invariants; caller search for each named helper.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `feedlot` 0–60 @ 120,000¢ | source-verified | `animals.json`, `registry-livestock-sales.ts:1316` | pass |
| `beef_feedlot` alias location | source-verified | `registry-livestock-sales.ts:1361-1376`, `calibrated-livestock.ts:27,52-57` | FF-F1 |
| Facility caps 600/1,000 | source-verified | `animals.json:231-250`, `buyLivestock:1582-1610` | enforced, not disclosed (FF-F2) |
| Grain+hay ration / silage substitute | source-verified | `livestock-ration.ts:73-77` | pass |
| Phase gain penalty live | source-verified (now-fixed) | `livestock-ration.ts:138-146`, `livestock-husbandry.ts:356`, `registry-livestock.ts:614` | resolved |
| Grass-only grade cap | source-verified (now-fixed) | `livestock-processing.ts:229-239` | resolved |
| 380→650 kg/180 d/FCR 6 | source-verified | `livestock-growth.ts:63-74` | pass |
| Grade ladder / caller isolation | source-verified | `livestock-processing.ts:209-243`, `markets.ts#spotQuoteForLot` | pass; proof FF-F5 |
| Pen mud/cold / pen_cleaning | source-verified gaps | `livestock-ration.ts:842`, `care.ts:54-135` | FF-F3/FF-F4 |
| Ledger/NAV/invariants | source-verified | `ledger.ts`, `scoring.ts#computeNav:757`, `invariants.ts` | pass (source) |

## What source cannot prove

Dispatcher reachability, cash ranking by grade, or pen profitability. Committed artifacts are dated evidence only.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
