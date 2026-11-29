# Stage 7 — Daily management chores

**Verdict: fully functional (source-verified).** Layer chores run through the species-chore seam with a claim-once guard, bound to worker capacity.

| Claim | Evidence | Source |
|---|---|---|
| Layer-relevant chores | source-verified | `species-husbandry.ts#SPECIES_CHORES.collect_eggs:115`, `care.ts#feed/water/bedding/deworm` |
| Scheduler/Night caller | source-verified | `perform_species_chore`, Night labour drivers (`labor-system.ts`) |
| Claim-once guard | source-verified | `species-husbandry.ts:65,233` (lastEggCollectDay) |
| Capacity binding / contractor fallback | source-verified | `labor-system.ts`, `machinery-labor.md` |

A blocked chore leaves an observable due state rather than silently applying the benefit. No runtime probe.
