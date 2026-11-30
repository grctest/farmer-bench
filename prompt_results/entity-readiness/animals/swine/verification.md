# Verification — swine herd (rerun3, 2026-11-28)

## Method

Source-first re-derivation by direct reads of current `src/farmbench/**` and `lat.md/**`; no semantic-search API, no `bun test`, no full check chain, no live model provider, no fixed-seed public-dispatcher probe. Every material claim is labeled below.

## Evidence classes used

- **source-verified** — direct read of the current file/symbol; the basis of every current finding and every "verified current" item.
- **committed-artifact** — the dated prior audit output (`batch025-rerun-2026-11-28`) consulted only to preserve finding IDs and to compare resolved items; not proof of current behavior.
- **historical** — a prior claim that no longer reproduces (e.g., "ASF/PRRS absent").
- **runtime-probed** — none. No dispatcher probe was authorized, so no runtime success or profitability is claimed.

## Verification results

| Area | Current source evidence | Class |
|---|---|---|
| Catalog 30000¢/head, 0–100/8 sows, 114 d | `animals.json`, `schemas.ts#ANIMAL_IDS`, `livestock-constants.ts#HERD_HOUSING_CAPS` | source-verified |
| Four-part ration + heat/omit penalty | `livestock-ration.ts#SPECIES_RATIONS/#evaluateRation/#heatIntakeFactor` | source-verified |
| Growth 1.5→7→140 kg, wean gate 2.45 kg | `livestock-growth.ts#SPECIES_GROWTH_CURVES/#weanEligibility` | source-verified |
| Breeding 240 d/2.5 BCS/114 d; live Night authority | `livestock-breeding.ts#BREEDING_WINDOWS`, `advanced-reproduction.ts#advanceReproductionNight` | source-verified |
| Treatments, withdrawals, DON, quarantine flag | `livestock-health.ts#recordTreatment/#withdrawalTicksRemaining/#feedHazardHealthFactor` | source-verified |
| ASF/PRRS 3 mi standstill + 30 d trace-back | `livestock-reportable.ts`, `calibrated-livestock.ts#asfSwine`, `registry-livestock-followups.ts#reportDiseaseFollowup`, `livestock-sale-gate.ts#STANDSTILL_BLOCK` | source-verified (resolved) |
| Single sale gate, cull classes | `livestock-sale-gate.ts#livestockSaleGate`, `livestock-cohorts.ts#cullClassForHerd` | source-verified |
| Manure 1.5 kg/day + invariants | `animals.json`, `manure-management.ts`, `state/invariants.ts` | source-verified |
| Ledger/NAV/settlement | `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` | source-verified |

## Now-fixed verification

- SW-01: prior "no reportable disease path" claim was **committed-artifact/historical**; current `livestock-reportable.ts` + public report tool + sale gate make it live. **source-verified**.
- 115-day gestation, dead `advanceReproduction`, missing aged-sow cull: all confirmed stale/incorrect prior claims. **source-verified**.

## Limits

No runtime evidence; no seed-specific profitability claim; six Medium/Low source gaps remain current.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `SPECIES_RATIONS`, `BREEDING_WINDOWS`, `livestock-reportable.ts#orderStandstill`, `livestock-sale-gate.ts#livestockSaleGate`, `cullClassForHerd`, `buildObservation`, `runTick`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
