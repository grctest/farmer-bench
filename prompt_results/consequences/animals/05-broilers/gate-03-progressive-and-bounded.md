# Gate 3 — Progressive and bounded (broilers)

Repeated nights of overstocking, wet litter, heat, water failure, phase error and uncollected mortalities worsen health, weight, FCR and disposal cost under clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated omission is simply repeated Nights with no corrective tool call | Night close argument schema (seed, ruleset, clock) |
| Registration/availability predicate | No registration needed; the tick applies to every live herd each Night | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Handler | Density ratio above 0.85 costs condition and lives; litter decays 2 points per Night | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` |
| Engine mutation | Disease annual risk scales with clamped density `[0,2]`; heat cuts intake from 32 C; phase-switch penalty charges transitions | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`, `#rationSwitchPenalty` |
| Scheduler/Night caller | Single Night close folds discipline, disease, mortality and ammonia/lameness readouts | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, `#ammoniaPpmForHerd`, `#lamenessScoreForHerd` |
| Persisted state | Integer head loss via the only death writer; carried mortality debt; FCR read from persisted weight | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`, `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight`, `#weightAtAgeKg` |
| Observation/alert | Escalating chore, care and disease alerts track the worsening trend | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`, `src/farmbench/engine/poultry.ts#poultryAlerts` |
| Recovery action | Late correction pays full chore/treatment cost but keeps residual health/weight loss | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Buyer/disposal gate | Progressive downgrade flows into grade and the late-sale haircut, not a silent reset | `src/farmbench/engine/livestock-processing.ts#meatChickenGrade`, `#applyLateSaleDiscountCents` |
| Ledger/NAV settlement | MISSING — disposal compounding (`advanceDisposalCompounding`) is a no-op under `standard`; only `realism_v1` or `enableDisposalCompounding` posts the compounding fine | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`, `#disposalCompoundCharge` |

Verdict: **Partially functional** — all nightly degradation is bounded and integer-settled, but compounding disposal cost does not accrue under the audited default ruleset.

Evidence class: **source-verified**.
