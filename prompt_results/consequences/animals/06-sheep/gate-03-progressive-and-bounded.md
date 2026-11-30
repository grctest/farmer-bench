# Gate 3 — Progressive and bounded (sheep)

Repeated grazing without rest, repeated copper dosing, skipped hoof/parasite checks and increasing predation worsen parasite load, health and survival under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated omission is repeated Nights with no corrective tool call | Night close argument schema |
| Registration/availability predicate | No registration needed; nightly decay applies to every live herd and paddock | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Handler | Parasite gain per graze day vs 0.95 decay per rest day; rest floor 21 days and 8 cm residual | `src/farmbench/engine/grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY`, `#PARASITE_DECAY_PER_REST_DAY`, `#PADDOCK_REST_DAYS_REQUIRED`, `#RESIDUAL_MIN_CM` |
| Engine mutation | Lameness score 0–3 from stale footbath in the wet, crowding and poor health; nightly health penalty at cull-level lameness | `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd`, `#LAMENESS_SCORE_CAP`, `#LAMENESS_CULL_SCORE`, `#LAMENESS_HEALTH_PENALTY` |
| Scheduler/Night caller | Copper doses accumulate across at most 16 stamps; disease density clamped `[0,2]`; mortality settles integer head | `src/farmbench/engine/livestock-nutrition.ts#MAX_COPPER_DOSE_STAMPS`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Persisted state | Health, parasite score, copper stamps, wool-carry days and debt worsen monotonically under caps | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Escalating chore, copper, lameness and predation alerts track the trend with severity | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`, `src/farmbench/engine/predation.ts#predationRiskView` |
| Recovery action | Late correction pays full cost but keeps residual fleece/health/grade loss | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `src/farmbench/engine/predation.ts#checkBarnHygiene` |
| Buyer/disposal gate | Progressive downgrade flows into carcass and fleece grades, never a silent reset | `src/farmbench/engine/livestock-processing.ts#sheepCarcassGrade`, `src/farmbench/engine/livestock-husbandry.ts#fleeceConditionGrade` |
| Ledger/NAV settlement | Drench, footbath, mineral and disposal costs post once each under integer cents | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
