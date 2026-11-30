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

## Renewal (current source, 2026-11-30)

**Stage 7 — Daily management chores** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `SPECIES_RATIONS`, `evaluateRation`, `observe-alerts.ts` copper domain alert, `BREEDING_WINDOWS`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
