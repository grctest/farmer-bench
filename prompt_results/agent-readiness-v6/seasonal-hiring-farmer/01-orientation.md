# Stage 1 - Orientation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** The five named reads are registered, phase-open and
together disclose pool depth, candidate stats, crew slots, fatigue/morale,
payroll due state and the payable wall.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_hire_market` | order 47.2, `*` | labor entry | none | - | reads market | pool, candidates, bands | - | `src/farmbench/tools/registry/labor.ts:896` | source-verified |
| Exposed | `get_observation` | order 0, `*` | observe | none | - | - | crew hint, readiness, alerts | - | `observe.ts:315`; `buildObservation` | source-verified |
| Exposed | `get_worker_performance` | labor-performance group | `workerPerformanceReport` | none | - | worker seams | performance, delegation | - | `tools/registry/labor-performance.ts:111` | source-verified |
| Exposed | `get_action_capacity` | scheduler group | `capacityResourcesForState` | none | - | reads fleet/payroll | slots, reserve, chore hours | - | `scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Exposed | `get_upcoming_obligations` | finance group | `upcomingObligationItems` | none | - | reads payables | wages, premiums, leases, tax | - | `finance/obligations-night.ts#upcomingObligationItems` | source-verified |
| Observable | payroll state | - | - | - | Night ages due day | `payrollDueDay`, `payrollOverdueDays` | `PAYROLL_NOW` notice | - | `labor-system.ts:1032-1113` | source-verified |

## Trace

- `get_hire_market` is a phase-`*` read in `laborToolEntries`
  (`labor.ts:896`) built on the same seeded `hireMarketPoolSize`/
  `hireMarketCandidate` helpers the hire handler uses, so pool depth and
  candidate stats are visible before hiring.
- `get_action_capacity` reports the same slot derivation dispatch uses
  (`capacityResourcesForState`), including ramp-adjusted effective crew hours
  and the overhead reserve (`scheduler.md#Capacity`).
- `get_upcoming_obligations` aggregates wages payable, term loans, premiums,
  rent and property tax (`obligations-night.ts:93-112`), and the same items
  feed `Observation.cashFlow` every round.
- `get_worker_performance` exposes worker seams and delegation quality, and
  `get_observation` carries crew hints and readiness.
- Night ages the payroll deadline and emits `PAYROLL_NOW`
  (`labor-system.ts:1032-1113`), so the due state is observable in the next
  morning read.

## Friction

No hidden status tool was found; the one caveat is that pool depth depends on
the season phase the *caller declares* (see stage 2), so "what the market
really is this week" is only observable if the caller passes the clock phase.
