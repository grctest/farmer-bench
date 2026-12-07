# Gate 2 - Immediate and stateful

The first material effect must change persisted state, not a notice.

| Trace item | Evidence |
|---|---|
| Public tool | `perform_species_chore choreId=walk_guardian_dogs` / `repair_yard` / `water_yard`; `manage_predation action=assign_guardian`; Night. |
| Handler | `performSpeciesChore` (species-husbandry.ts:453-518), `assignGuardian` (predation.ts:304-345). |
| First persisted effect | Walk writes `speciesDetail.lastGuardianWalk{YearIndex,Day}` and `predation.guardianWalk{YearIndex,Day}` (species-husbandry.ts:463-480); repair rewrites `yardSiting` (496-503); water rewrites `yardSiting.water` + `waterReserveL` (508-516); assign appends `guardianHerdIds` (337-343). |
| Night effect | Predation kill decrements `head`, appends a `death` movement, and clears the walk stamp at head 0 (predation.ts:742-759); injury debits `healthPct` by 5 (761-766); bedding/pest drift each Night (679-694). |
| Persisted / invariants | `assertPredationState` rejects a walk stamp on an empty herd (invariants-livestock.ts:225-237) and bounds `guardianHerdIds` by `WORKING_DOG_CAP` (238-245). |
| Ledger | Chore cost posted labor/cash (species-husbandry.ts:538-554); controls/disposal posted via `pay` (predation.ts:210-230). |

## Verdict: Fully functional
Every first effect lands in persisted herd state (yard flags, walk stamps, assignment ids, head,
health, bedding/pest), and the empty-herd walk invariant is enforced by both Night kill and daily
mortality paths.
