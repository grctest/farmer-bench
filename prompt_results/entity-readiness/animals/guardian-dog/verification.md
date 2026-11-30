# Verification — guardian dog (rerun3, 2026-11-28)

## Method

Source-first re-derivation by direct reads of current `src/farmbench/**` and `lat.md/**`; no semantic-search API, no `bun test`/full check chain/live provider, no fixed-seed public-dispatcher probe.

## Evidence classes

- **source-verified** — direct read of the current symbol; basis of every finding.
- **committed-artifact** — dated prior audit output used only for finding-ID continuity.
- **historical** — stale prior claim (none promoted here).
- **runtime-probed** — none; no runtime success or profitability claimed. The controlled zero-vs-four-dog predation comparison was **not** re-probed (no operator authorization).

## Verification results

| Area | Current source evidence | Class |
|---|---|---|
| 40000¢/head, no products, 4-dog cap | `animals.json`, `livestock-constants.ts#WORKING_DOG_CAP`, `registry-livestock-sales.ts` | source-verified |
| No ration/growth/breeding entries, fails safe | `livestock-ration.ts#evaluateRation`, `livestock-growth.ts`, `livestock-breeding.ts` | source-verified |
| Chore + stamp | `species-husbandry.ts#SPECIES_CHORES/#guardianWalkReduction` | source-verified |
| Live predation seam | `predation.ts#assignGuardian/#assignedGuardianReduction/#predationRisk` | source-verified |
| Stale install path | `predation.ts#PREDATOR_CONTROLS/#installPredatorControl` | source-verified (GD-01) |
| No sale/money-mint | `livestock-sale-gate.ts`, `livestock-processing.ts` | source-verified |
| Yard siting consequential | `livestock-welfare.ts`, `guardianWalkReduction` | source-verified |

## Now-fixed

- None promoted to resolved this re-run; all five prior findings still reproduce at source (two doc-path/stale-premise, one cap premise, two Low).

## Limits

No controlled runtime predation probe; no seed-specific profitability claim; five source gaps remain current.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `buyLivestock`, `assignGuardian`, `assignedGuardianReduction`, `guardianWalkReduction`, `predationRisk`, `species-husbandry.ts#SPECIES_CHORES`, `perform_species_chore`, `herdWelfare`, `livestockSaleGate`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
