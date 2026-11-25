# Verification — species-chore steward farmer

## Documents and source read

- Prompt: `prompts/76-species-chore-steward-farmer.md` (full).
- Design docs: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md` (Field and animals; Crop and animal expansion), `lat.md/tool-plumbing.md` (Livestock tools), `lat.md/tools.md`, `lat.md/navigation.md` inventory, `lat.md/tool-domains.md`, `lat.md/livestock-systems.md` (Species-specific husbandry; Predation and barn hygiene; Welfare and husbandry; Housing and grazing), `lat.md/livestock.md` (Herds; Detail levels; Poultry lifecycle and hatchery), `lat.md/community-welfare.md` inventory, `lat.md/machinery-labor.md` inventory, `lat.md/scheduler.md` inventory, `lat.md/finance.md`, `lat.md/finance-night.md` inventory, `lat.md/scoring.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`; root `README.md` and `CHANGELOG.md`.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`, `#isToolAvailableInPhase`; `src/farmbench/tools/input-schema-fallbacks.ts` and `input-schema-fallbacks.json`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts:1169,1387`; `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/tools/registry/predation.ts#predationToolEntries`; `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/livestock/registry-livestock.ts#resolveProductUnitDraw` (:230-277); `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (:1034-1233); `src/farmbench/catalog/data/animals/animals.json` (`guardian_dog`); `src/farmbench/engine/species-husbandry.ts` (`SPECIES_CHORES`, `detailKindFor`, `performSpeciesChore`, `speciesChoreAlerts`, `registerSpeciesDetail`, `advanceSpeciesChoresNight` :329-403); `src/farmbench/engine/care.ts` (`CARE_TASK_SPECS`, `careStatus`, `herdIsNeglected`, `recordCareTask`); `src/farmbench/engine/predation.ts` (`registerPredation`, `predationRisk`, `predationRiskView`, `installPredatorControl`, `advancePredationNight`, `predationAlerts`); `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (:542-565,603,993); `src/farmbench/engine/systems.ts#createStandardSystems`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/observe.ts#buildObservation`, `observe-views.ts:1779,1791`, `observe-alerts.ts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts:439-453`, `invariants-livestock.ts#assertPredationState`.

## Evidence classes used

- **source-verified** for registry, schema, dispatcher, handler, chore, care, predation, Night-caller, observation, ledger and invariant claims, including the absent `advanceSpeciesChoresNight` caller established by call-site search.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json` profitability flags and the catalog animal id.
- **historical** for prior `agent-readiness*/` material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, fixed-seed dispatcher probes, runtime probes or live providers were executed. No seed, ruleset, opening scenario or livestock-detail level was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check SC-01 and SC-02 before treating them as open.
- Night decay/notice behavior, predation-band deltas and chore economics remain unresolved without a runtime run.
- `community-welfare.md`, `machinery-labor.md`, `scheduler.md` and `finance-night.md` were consulted as context only; all substantive claims cite source symbols.
