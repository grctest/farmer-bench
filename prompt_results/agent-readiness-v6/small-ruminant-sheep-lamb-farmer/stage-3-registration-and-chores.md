# Stage 3 - Registration and chores

Verdict: **Fully functional**.

Goal: register species detail, perform hoof/parasite checks and guardian-dog walks on the compatible herd, feed/water/mineral, husbandry tasks - with species gates and paid intervals.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Registration | `registerSpeciesDetail` (`src/farmbench/engine/species-husbandry.ts:804`) via `manage_species` (`speciesHusbandryToolEntries`, `src/farmbench/tools/registry/species-husbandry.ts:21`) | source-verified |
| Chore table | `SPECIES_CHORES` (`species-husbandry.ts:176`): `hoof_check` (`:198`), `parasite_check` (`:205`), `walk_guardian_dogs` (`:212`) with costs/intervals/health deltas | source-verified |
| Chore ids | `SpeciesChoreId` / `isSpeciesChoreId` (`:243,246`) - exact ids, no aliases invented | source-verified |
| Execution | `performSpeciesChore` (`:275`) dispatches each id (`:452-466`), charges labour, stamps `lastHoofCheckDay` etc. (`:140-156`) | source-verified |
| Species gates | layer/broiler -> poultry, sheep/doe/goat -> small ruminant, guardian_dog/dog -> working dog (per `lat.md/livestock-systems.md#Species-specific husbandry`); `registerSpeciesDetail` rejects a second registration | source-verified (doc + symbol) |
| Guardian walk | `guardianWalkReduction` (`species-husbandry.ts:602`) is the cross-herd authority feeding the predation risk product; requires a live dog | source-verified |
| Night | `advanceSpeciesChoresNight` (`:937`) called from `runNightDomainPasses` (`labor-system.ts`) - F12-01 not reproduced | source-verified |
| Alerts | `speciesChoreAlerts` (`:666`) with enabling tools | source-verified |
| Minerals | `manage_livestock` feed/water/minerals through `manageLivestockHusbandry` (`registry-livestock-husbandry.ts:77`); copper-safe dosing in `livestock-nutrition.ts` | source-verified |

## Gate results

- Exposed: pass - one tool entry, exact chore ids.
- Reachable: pass - species detail registered first; paid intervals gate repeats.
- Executed: pass - synchronous state mutation plus ledger charge.
- Effective: pass - health/litter/check stamps change on the herd.
- Observable: pass - due alerts name the chore and enabling tool.
- Settled/durable: pass - stamps persist; Night decays litter.
- Repeatable: pass - next interval re-enables the chore.

No findings at this stage.
