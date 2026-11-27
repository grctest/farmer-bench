# Stage 5 — Nightly losses

**Question:** are predation and disease losses settled by calendar day?

**Source-verified chain:**
- `src/farmbench/engine/predation.ts:595-714` — `advancePredationNight`: decays hygiene, rolls `predationRisk`, then `injury`/`kill` events; records `PRED-EVENT-<year>-<day>-<herd>-<n>` with `kind: injury|kill|stress`, caps at `MAX_PREDATION_EVENTS = 24`, and posts kills as `death` movements so disposal clocks see them (`:653-711`).
- Killed head reduce `herd.head` and `valueCents`; a guardian walk stamp is cleared if a kill empties the dog herd.
- `src/farmbench/engine/livestock.ts:359-373` resolves event flags before the night tick; `src/farmbench/engine/livestock-tick.ts:697-703` applies `applyFoxRaid` head loss on range/pasture; `settleMortality` (`livestock-tick-helpers.ts`) settles disease/water/feed/thermal integer loss and the carried debt.
- Disease hazard uses `annualRisk = 0.02 × housingRisk × (0.5 + density) × (1 - vaccinationCoverage) × programmeMultiplier × max(1, introductionMultiplier)` per `lat.md/livestock-systems.md:25`, with `introductionMultiplier` from `predationIntroductionMultiplier`.

**Assessment:** Losses are real integer head reductions with ledger/movement records, not notices. Both the seeded seasonal draw and the event-driven raid path are live on the Night phase. No runtime probe run; no numeric loss totals claimed.

**Fix:** none for settlement; the observation gap (F1) remains the agent-facing problem.
