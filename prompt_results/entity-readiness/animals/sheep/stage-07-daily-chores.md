# Stage 7 — Daily management chores

**Verdict: mostly functional (source-verified); SH-06.** Feed/water, parasite check, paddock moves and annual shear are wired; literal FAMACHA/scrapie ids are the gap.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_CHORES.parasite_check` live | source-verified | `species-husbandry.ts:129`, claim-once `:78` |
| `CARE_TASK_SPECS.deworm`/`foot_trim`/`shear` | source-verified | `care.ts:54-135` |
| `ROUTINE_PROCEDURES.tag_id` allows sheep | source-verified | `routine-husbandry.ts:61-69` |
| Scheduler/Night + capacity binding | source-verified | `labor-system.ts`, `livestock-detail-tick.ts` |
| `famacha_score`/`scrapie_tag` ids | **terminology gap** | SH-06 |

No runtime probe.
