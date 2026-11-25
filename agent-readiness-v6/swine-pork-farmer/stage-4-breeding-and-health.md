# Stage 4 — Breeding and health

Stage verdict: Fully supported by source — species windows, gestation/litter progression, colostrum aliases, withdrawal, reportable-disease standstill, and skill-gated routine procedures are wired.

## Scope

`manage_livestock` breed/parturition/colostrum (`give_colostrum` only if separately registered), treat, report_disease, standstill_status; castrate/tag_id skill gates; `manage_herd_work` weigh/drench only where real.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` (`colostrum`, `give_colostrum`, `report_disease`, `standstill_status`); `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` | source-verified |
| Provider schema / fallback / aliases | action aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `give_colostrum`/`feed_colostrum` registered aliases | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | followup action table routes breed/parturition/colostrum/treat/report_disease/standstill; routine procedures use state skill | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`; `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`; `src/farmbench/engine/livestock-health.ts#recordTreatment`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`; `src/farmbench/engine/herd-work.ts#runWeighSession` | source-verified |
| Scheduler / Night caller | disease progression in live tick; herd-work Night via `advanceHerdWorkNight` | source-verified |
| Persisted state / invariants | treatment/withdrawal and colostrum reserves; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `get_herd_status`, `standstill_status`, treatment records | source-verified |
| Ledger / NAV / scoring | treatment/vet costs post cash; survival/condition feed NAV | source-verified |

## Positive path

Swine breeding windows permit service; parturition banks a colostrum reserve; `give_colostrum` within the newborn window; treatment records a withdrawal; reportable disease triggers standstill; weigh/drench sessions complete with state-derived skill.

## Negative / guard path

Out-of-window breeding, late colostrum, active withdrawal, reportable-disease standstill, and low operator skill all reject with specific codes. `mix_tmr` is not required for swine.

## Source citations

- `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`
- `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`
- `src/farmbench/engine/livestock-health.ts#recordTreatment`
- `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups`

## Findings

No stage-specific finding.
