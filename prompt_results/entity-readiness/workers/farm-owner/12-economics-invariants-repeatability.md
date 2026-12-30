# 12 — Economics, invariants and repeatability

**Stage verdict: not re-probed for runtime; source-verified partial.**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| Owner unpriced labour | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0`, `ownerLaborCostCents`, `ownerWorkOutcome` (`labor.ts:532,670,678`); no ledger posting for owner hours | source-verified |
| Hired payroll compared | `settleWorkerPay` → `wagesPayableCents` at Night (`labor-system.ts:1000-1005`); `pay_payroll` posts one `labor`/`cash` entry plus comp premium (`labor-payroll.ts:95-130`) | source-verified |
| Owner hours not in liabilities | `scoring.ts:1700-1705` reads `wagesPayableCents` + worker withholdings only; no owner wage | source-verified |
| Invariants | `assertStateInvariants` (`invariants.ts:256`) includes `assertDelegationState` (org hierarchy), `assertLabourWorkers` (worker bounds), and wellbeing bounds (`invariants-extra.ts:3169-3189`) | source-verified |
| Invariant across tick | `runTick` (`tick.ts`) runs the invariant hub; `endPhase` resolves season cadence to Night (`facade.ts`) | source-verified |
| Workload state survives ticks | `extendedSystems.wellbeing` persisted; reset only `workedHoursToday` at Night (`labor-system.ts:452`) | source-verified |
| Year boundary | `clock`/`advancePhase` rolls day 365 into the next `yearIndex` (`clock.ts`); no owner-specific year reset | source-verified |
| Repeatability | not re-probed — no fixed-seed 365-day run performed | not re-probed |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | n/a (scoring/invariants) | — |
| Reachable | yes — invariants run on every validated tick | `invariants.ts:256` |
| Executed | yes — hub includes delegation/labour/wellbeing checks | `invariants.ts:159` |
| Effective | yes — owner hours cost zero, hired wages settle once | source-verified |
| Observable | yes — `get_nav_breakdown`, `get_obligations` etc. | `observe` |
| Settled / durable | yes | source-verified |
| Repeatable | **not re-probed** — technical support and economic viability are reported separately; one seed does not establish profitability | not re-probed |

## Gaps

- **F-09 (Low):** zero-wage guarantee is caller-side.
- Economic viability: source shows no owner wage expense, so the owned-labour books are
  balanced by construction; whether the 365-day attempt is profitable is not established.
