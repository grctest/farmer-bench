# Verification — breeding and genetics farmer

## Documents and source read

- Prompt: `prompts/47-breeding-genetics-farmer.md` (full).
- Design docs: non-test `lat.md/` inventory and `lat.md/agent-readiness.md`; root `README.md` and `CHANGELOG.md` consulted.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` (:209-214, :788-792), `src/farmbench/tools/registry/advanced-systems.ts` (`advancedSystemsToolEntries`), `src/farmbench/tools/registry/advanced-reproduction.ts` (`advancedReproductionToolEntries`), `src/farmbench/tools/registry/foundation.ts` (`foundationToolEntries`), `src/farmbench/tools/livestock/livestock.ts` (`manage_livestock`), `src/farmbench/tools/livestock/registry-livestock-depth.ts` (`getGeneticsStatus`, `manageLivestockDepth`, `matingRecommendations` :725, `parseBreedingCandidates`, :136/:281, :690-720), `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`breedLivestock`, :1424), `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/tools/registry/markets.ts` (`send_to_processing`), `src/farmbench/engine/livestock-genetics.ts` (`selectMatings` :197, `selectionIndex`, `inbreedingCoefficient` :158, `pedigreeInbreedingPct` :366, `resolveCalvingGenetics` :405, `ledgerBreedingCandidates` :453-493, `geneticsBookValueAdjustment` :525, `replacementRate` :261/:509), `src/farmbench/engine/livestock-breeding.ts` (`breedingReady`, `advanceHerdGestation`, `defaultCullPriceCentsPerHead` :136), `src/farmbench/engine/advanced-reproduction.ts` (`scheduleSyncProtocol`, `transferEmbryo` :271-324, `advanceReproductionNight`, `breedable` :99-105), `src/farmbench/engine/livestock-ration.ts` (`conceptionProbability`), `src/farmbench/engine/livestock-cohorts.ts` (`GENETICS_LEDGER_CAP`, `appendGeneticsRecord` :864, `ensureIndividuals` :224, `writeHerdCalvingGenetics` :1175), `src/farmbench/engine/livestock-detail-tick.ts:298`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-husbandry.ts` (`arrivalStandstill`), `src/farmbench/engine/observe-alerts.ts:1342-1374`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts` (no genetics bucket), `src/farmbench/engine/state/invariants.ts`.

## Evidence classes used

- **source-verified** for registry, handler, pedigree math, calving-genetics writers, ET donor validation, caller-candidate override and absence of a scoring bucket.
- **committed-artifact** for published profitability flags.
- **historical** for prior v4 material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, dispatcher probes, or live providers were executed. No seed/ruleset/opening scenario was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check before treating BG-07/BG-14/BG-15 as open.
- Genetic-gain economics, full-gestation cycles and large-herd ledger paging are unresolved without a runtime probe.
