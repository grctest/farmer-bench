# Scheduling, capacity and fatigue.

## Scope

Verify a standing duty set with `setStandingDuty` places the operator on the right days, that `workerAvailable` respects duty assignments, hours and fatigue, and that `runNightDomainPasses` advances rest and availability at Night. Check that one operator cannot drive two machines at once, that fatigue or overtime changes no-show or injury risk via `noShowProbFor` and `heatInjuryFactor`, and that an over-capacity request queues or routes to a contractor with an actionable activation path rather than being paid and dropped.

## Gate assessment — Effective

| Stage | Variable actually changes | Evidence class | Result |
|---|---|---|---|
| 1 | Specialty recorded on seam; qualification gate consumes it | source-verified | Pass |
| 2 | Bad conditions refused/penalised; mud/frozen wear uplift | source-verified | Pass |
| 3 | Skill and certificate change acceptance and harvest settlement | source-verified | Partial |
| 4 | Fatigue, no-show, daily hour cap and double-booking change outcomes | source-verified | Pass |
| 5 | Reliability affects no-show probability; failed reviews withhold pay | source-verified | Pass |
| 6 | Wages post once; morale/quit responds; NAV includes payable | source-verified | Pass |
| 7 | Heat raises injury odds; missing cert blocks work | source-verified | Pass |
| 8 | Performance score prices settlement; coaching raises it | source-verified | Pass |
| 9 | Engine hours, condition, service due, maintenance cost | source-verified | Pass |
| 10 | Cold start, lay-up, reserve floor, trafficability change execution/cost | source-verified | Pass |
| 11 | Header mismatch and combine settings change persisted lot | source-verified | Pass |
| 12 | Contractor cost/capacity real and bounded | source-verified | Pass |
| 13 | All named losses/costs reach ledger and scoring | source-verified | Pass |

## Trace

- Effects read persisted truth: `machineCapabilityVerdict` reads machine
  condition/fuel/tank/lay-up; `combineLossFromSettings` reads machine settings
  and order effectData; `workerSkillFactor` reads worker skill/fatigue/perf.
- Caller labels cannot manufacture outcomes: `operatorQualifiedForOperation`,
  `withinSpendAuthority`, `bookContractor`'s `offeredRateCents` rejection all
  use state-derived limits.
- **Gap (F-01):** skill does not change machine breakdown probability or wear;
  only harvest settlement value and certification do.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: effective (skill→breakdown channel absent)
