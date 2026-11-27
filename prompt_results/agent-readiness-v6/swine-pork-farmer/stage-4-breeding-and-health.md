# Stage 4 — Breeding and health

Stage verdict: **Fully functional by source**.

## Scope

`manage_livestock breed/parturition/colostrum/treat/report_disease/standstill_status`, castrate/tag_id, herd-work weigh/drench where real.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manage_livestock breed/parturition/colostrum/treat/report_disease/standstill_status`, castrate/tag_id, herd-work weigh/drench where real. | source-verified |
| Reachable | `manage_livestock` layered handlers: registry-livestock-husbandry.ts, registry-livestock-followups.ts, registry-livestock-depth.ts; `give_colostrum` separately registered in foundation.ts:128. | source-verified |
| Executed | Aliases mapped and species windows enforced by `BREEDING_WINDOWS`; caller `skill` ignored by routine procedures. | source-verified |
| Effective | `giveColostrum` gates on a birth inside the window; `recordTreatment` writes withdrawal; `advanceHerdDisease` runs at Night. | source-verified |
| Observable/recoverable | Colostrum status, due parturition and withdrawal are observable with named enabling tools. | source-verified |
| Settled/durable | Treatment and disease costs post once; withdrawal protects later sales. | source-verified |
| Repeatable/economical | Breed, observe parturition, give colostrum in-window, treat with withdrawal; assert persisted litter, colostrum and treatment records. / Give colostrum outside the newborn window or castrate with unqualified labor; assert a specific rejection with unchanged state. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_livestock breed/parturition/colostrum/treat/report_disease/standstill_status`, castrate/tag_id, herd-work weigh/drench where real.
- **Registration and availability predicate:** `manage_livestock` layered handlers: registry-livestock-husbandry.ts, registry-livestock-followups.ts, registry-livestock-depth.ts; `give_colostrum` separately registered in foundation.ts:128.
- **Handler:** Aliases mapped and species windows enforced by `BREEDING_WINDOWS`; caller `skill` ignored by routine procedures.
- **Engine mutation:** `giveColostrum` gates on a birth inside the window; `recordTreatment` writes withdrawal; `advanceHerdDisease` runs at Night.
- **Scheduler / Night caller:** Gestation/litter progression persists; colostrum mortality inputs feed reserve calculations.
- **Persisted state and invariants:** Records bounded by `assertLivestock`; withdrawal and standstill are state-derived.
- **Observation / alert:** Colostrum status, due parturition and withdrawal are observable with named enabling tools.
- **Ledger / NAV / settlement:** Treatment and disease costs post once; withdrawal protects later sales.

Exact source symbols: src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS; src/farmbench/engine/livestock-nutrition.ts#giveColostrum; src/farmbench/engine/livestock-health.ts#recordTreatment; src/farmbench/engine/livestock-disease.ts#advanceHerdDisease; src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure.

## Positive path

Breed, observe parturition, give colostrum in-window, treat with withdrawal; assert persisted litter, colostrum and treatment records.

## Negative / guard path

Give colostrum outside the newborn window or castrate with unqualified labor; assert a specific rejection with unchanged state.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
