# Stage 7 — Daily management chores

**Verdict: mostly functional (source-verified); B-F4/B-F6.** Brooder/litter chores and generic feed/water are live; no mortality-pickup id and no hard water gate.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_CHORES.check_brooder/manage_litter` live | source-verified | `species-husbandry.ts:101-115`, claim-once `:56-62` |
| `CARE_TASK_SPECS` feed/water/bedding | source-verified | `care.ts:54-135` |
| Scheduler/Night + capacity binding | source-verified | `perform_species_chore`, `labor-system.ts` |
| No `mortality_pickup` id | **gap** | B-F4 |
| Water outage only lowers intake | **gap** | B-F6 (`livestock-ration.ts:842`) |

No runtime probe.
