# Stage 2 - Market timing

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** The market is seeded and the wage band, headcount
cap, duplicate-id guard and cash rollback are solid. But the season phase that
selects surge and pool is caller-declared, and no-show odds are not bounded by
the candidate's reliability when no index is named.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `hire_worker` `action=hire`, M/A/E | `externalLaborAllowed` gate | `laborToolEntries` | creates worker | - | `labour.workers`, worker seam | result echoes market | hiring cost | `src/farmbench/tools/registry/labor.ts:313-768` | source-verified |
| Reachable | external labour | `available: externalLaborAllowed` | - | - | - | run config | - | - | `labor-management.ts:154-156` | source-verified |
| Executed | seeded pool | `hireMarketPoolSize` | - | - | `labor.market` stream | - | pool size | - | `labour-management.ts:619-653` | source-verified |
| Executed | candidate | `hireMarketCandidate` | - | - | same stream | - | skill/reliability/ask | - | `labour-management.ts:717-770` | source-verified |
| Effective | surge pricing | `hireSurgeMultiplier` | `hiringCostCents` | ledger labor/cash | - | - | urgencyPremium | debit | `labour-management.ts:568-572, 614-616, 677-690`; `labor.ts:600-608, 697-713` | source-verified |
| Effective | wage band | catalog `wage_bands` | clamp | worker wage | - | - | `WAGE_OUT_OF_BAND` | payroll base | `labor.ts:440-492` | source-verified |
| Executed | headcount/dup/cash | - | - | refuses | - | - | `HEADCOUNT_EXCEEDED`, `DUPLICATE_WORKER`, `INSUFFICIENT_FUNDS` | rollback | `labor.ts:334-343, 625-654` | source-verified |
| Effective | reliability/no-show | worker seam | `upsertWorkerSeam` | persisted | Night attendance | seam | echoed overrides | - | `labor.ts:527-578, 660-672` | source-verified |

## Trace

- `hire_worker` is one `labor` entry, M/A/E, gated by `externalLaborAllowed`
  (`labor.ts:313-320`; `labour-management.ts:154`).
- The phase is `stringArg(input,'seasonPhase') || onboardingPhaseForDay(clock.day)`
  (`labor.ts:362-365`). `hireMarketPoolSize`, `hireMarketCandidate`,
  `hireSurgeMultiplier` and `hiringCostCents` all use that declared string
  (`labor.ts:378-400, 600-608`). A non-peak string yields the 12-16 pool and
  1x pricing even during planting/harvest; the value is echoed in
  `ignoredArgs` when it differs from the clock (`labor.ts:673-677`).
- Candidate index is clamped into `[0, poolSize-1]` (`labor.ts:383-390`).
  A declared skill is capped at the pool/candidate ceiling; with a named
  candidate, declared reliability is capped at the candidate's and
  `noShowProb` is floored at `1 - candidate.reliability` (`labor.ts:406-430, 552-578`).
- Hiring cost posts `labor` debit / `cash` credit, and `finance.cashCents`
  is decremented by the same amount (`labor.ts:697-730`). Cash is checked
  first, so a refused hire posts nothing (`labor.ts:625-634`).
- Wage is clamped to the catalog band and refused outside it
  (`labor.ts:461-492`); certifications cannot be declared at hire
  (`labor.ts:505-520`).

## Findings

- **SH-01 (High).** The declared `seasonPhase` is caller-controlled and drives
  real economics: an agent can hire in a peak window with `seasonPhase:
  'off'` to pay 1x instead of 1.35-1.4x and see the off-peak pool. The same
  value is reported as `ignoredArgs`, which is materially misleading. Fix:
  always use `onboardingPhaseForDay(state.clock.day)` in
  `src/farmbench/tools/registry/labor.ts:362-365` (or refuse a mismatch), and
  never echo a used value as ignored.
- **SH-02 (High, prior H-02 still open).** Without a candidate index,
  `marketNoShowFloor` is undefined, so `noShowProb` may be declared 0 even
  when `reliabilityScore` is 0.6 (`labor.ts:556-578`). Fix: always floor at
  `1 - reliabilityScore` and cap the declared value at that floor.
- **SH-05 (Medium).** An out-of-range `index` is clamped, so the agent is
  told it hired "index 20" and silently gets the last slot. Fix: return
  `VALIDATION_ERROR` with the pool size.
