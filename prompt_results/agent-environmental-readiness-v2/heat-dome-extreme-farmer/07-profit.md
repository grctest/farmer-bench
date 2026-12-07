# Stage 7 — Profit

Does a fixed-seed 365-day year make the heat dome consequential and reward
planning around it, or is it cosmetic?

## What works

- The dome has a real seeded arm per year (`heatDomeArmedForYear`), a real
  persisted event, and a real yield effect at flowering, so over many seeds it
  can move a year's NAV.
- The agent has read access to the arm and streak (`get_extreme_outlook`) and
  can decide planting timing, so a planning edge is at least expressible.

## What is broken or missing for an AI agent

- **Planning is nearly impossible.** With a 1-day trigger, a fixed 0.075 loss,
  and no forecast of the arm, the agent has almost no lead time or signal to act
  on. The "edge" of the persona (staging planting around the dome) has nothing
  to stage against.
- **Severity does not change the payout**, so there is nothing for a planner to
  optimise across dome strengths.
- **Duplicate events and self-compounding** can make losses swing wildly for a
  reason the agent cannot observe or influence, which corrupts any profit signal.
- **No attribution.** Without a per-event loss record, a fixed-seed comparison
  (dome vs no-dome) cannot be read from the observation surface, so the agent
  cannot learn whether its planning helped.
- **Kill gate fires without a dome**, so a profitable-looking year can be
  destroyed by a single hot day that the dome outlook never warned about.

## Fix

1. Implement the Stage 3 multi-day trigger and de-duplication so the event is a
   distinct, plannable hazard.
2. Implement the Stage 4 severity-driven loss so different domes pay
   differently.
3. Add the Stage 6 per-event loss record and a counterfactual read (dome vs
   no-dome on the same seed) so the profit lens is measurable rather than a
   proxy.

## Verdict

The heat-dome tech tree is **live but not plannable or fair**: it can fire,
it can hurt, but an agent cannot reliably see it coming, cannot differentiate
its severity, and can be penalised by dome-like heat that is not the event at
all. It is closer to cosmetic-plus-lottery than to a skill-testing extreme.
