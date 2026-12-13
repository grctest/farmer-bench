# Stage 7 - Outcome

Question: do `delegationQuality`/`delegationQualityPct`, performance reads, capacity and completed work prove extra hands create real schedulable capacity, delegated work settles, scores stay distinct and payroll/compliance costs reconcile to cash and NAV?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Delegation quality | engine | `delegationQuality` | `src/farmbench/engine/worker-performance.ts:62-78` |
| Conduct | runner | `delegationQualityPct` | `src/farmbench/runner/conduct.ts:425`, `:488-490` |
| Performance read | `get_worker_performance` | `performanceScore`, `delegationQuality` | `worker-performance.ts:375-400` |
| Capacity | scheduler | `capacityResourcesForState`, `schedulableCrewSlots` | `src/farmbench/engine/scheduler/capacity.ts:362-440`, `:700-713` |
| Crew hours | capacity | `crewHours` from crew count and fatigue | `capacity.ts:545-560` |
| Night delegation | labor system | `advanceReproductionNight`... `advanceDelegationNight` | `src/farmbench/engine/labor-system.ts:538-545` |
| Wages/penalties | ledger | `postLedgerEntry` | `src/farmbench/engine/ledger.ts:147` |
| NAV | engine | `scoreFarmRun` / `computeNav` | `src/farmbench/engine/scoring.ts:13`, `:1063` |
| Invariants | tick | `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` |

## What works

- Each hired hand adds one to `crew` (`1 + employed`), and crew hours scale with crew, onboarding factor and fatigue - so extra hands do create real schedulable capacity.
- Delegated tasks move through persisted lifecycle state, are reviewed or failed at Night, and the review outcome feeds `delegationQuality`, which flows into conduct exactly once.
- Wages, penalties and comp are posted to the ledger, and NAV reads cash, inventory, liabilities and herd values from state.
- The three worker scores remain distinct: attendance reliability (`reliabilityScoreFor`), rolling work quality (`performanceScore`) and review discipline (`delegationQuality`) with separate defaults.

## What is broken or missing

- **Crew economics are unproven** (prior CRE-01 still open): no fixed-seed 365-day run shows that a large crew's added output covers wages, comp, penalties and hiring. The reference economies are unprofitable, so the persona's profitability cannot be assumed.
- **The owner hour cap is not binding** (`availableOperatorIds`), so capacity is not fully constrained and the crew-size effect is overstated relative to the published day.
- **`schedulableCrewSlots` removes at most one slot for any chore reserve** (`max(1, effectiveCrew - 1)`), which is a coarse approximation for a large crew.
- **No runtime probe**: whether delegated work actually completes in a dispatcher session is not proven.

## Verdict for this stage

Partially functional / economically unproven: capacity and settlement are wired, but no run establishes that a multi-foreman crew pays for itself.

## Fixes

1. Add a fixed-seed crew-size sweep (0..10 hands) that reconciles terminal cash + inventory + liabilities + NAV and reports marginal return per hire.
2. Enforce the owner cap so the capacity model matches the band.
3. Replace the one-slot chore reserve approximation with a reserve-hours reduction.

## Regression scenarios

- Positive: adding a hand raises phase crew hours and completed delegated work, with wages posted once.
- Negative: a crew of ten with no completed work has lower NAV than a solo farm (wages without output); scores for reliability, performance and delegation remain distinct.
