# Stage 6 — Mortality settlement

**Verdict: Mostly ready.** Neonatal losses are real, unavoidable for newborn herds and capped to the newborn cohort; condition divergence exists but is coarse and the loss breakdown is not auditable.

## What works

- `herdDiscipline` accumulates `headLost` from brooder, creep and cold-wet assessments (`livestock-husbandry.ts:285-385`); `livestock-tick.ts:561-563` subtracts it from `headAfterFox` at Night, and the tick handles natural births/expiry of `newbornHead` (`livestock-tick.ts:1092-1103`).
- Cold-wet loss is capped to the cohort: `Math.min(cohort, Math.max(1, ceil(cohort × newbornLossShare)))` (`livestock-husbandry.ts:376-382`); creep loss is capped the same way (`:299-303`).
- `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` is used in the live tick (`livestock-tick-helpers.ts:278`), so protected vs unprotected herds diverge through health/gain → weight → condition; `bcsTrend` is readable in `get_herd_status`.
- `src/farmbench/engine/livestock-reserves.ts#dailyMortality` is now called in live settlement (`livestock-tick-helpers.ts:416-443`), so neonatal deaths combine with ordinary mortality.

## What is broken / missing for an agent

- No persisted neonatal loss breakdown (`newbornLossShare`, `creepLossHead`, brooder losses): only free-text `HUSBANDRY_DISCIPLINE` notices survive (`livestock-tick.ts:564-575`), and those are Night-only and capped to 3 (`livestock-husbandry.ts:417`).
- Condition is a weight-bucketed 1–5 score with no dedicated neonatal view, so an agent cannot isolate a protected cohort's trajectory.
- Head loss does not re-price `herd.valueCents` (`scoring.ts:392-393`), so the NAV consequence is indirect.

## How to fix

- Persist a bounded `neonatalLossBreakdown` per herd per night and echo it in `get_herd_status`/observation; align notice codes with enabling tools; price head loss into NAV.

## Citations

`lat.md/nutrient-herd-detail#Body condition and hazards` and `#Reserves and mortality`; `src/farmbench/engine/livestock-husbandry.ts:285-385,417`; `src/farmbench/engine/livestock-tick.ts:561-575,1092-1103`; `src/farmbench/engine/livestock-depth.ts:9-16`; `src/farmbench/engine/livestock-tick-helpers.ts:278,416-443`; `src/farmbench/engine/scoring.ts:392-393`.
