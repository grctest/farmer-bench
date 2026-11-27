# Stage 1 — Hiring

**Question:** Do `get_hire_market`/`hire_worker`/`fire_worker` enforce the 10-hand cap, duplicate ids, candidate-derived quality, wage bands, surge pricing, onboarding and immediate ledger cost?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `get_hire_market`, `hire_worker`, `promote_worker`, `fire_worker` registered | `src/farmbench/tools/registry/labor.ts#laborToolEntries` (orders 47–49.87) | source-verified | Pass |
| Market pool, surge multiplier and candidate quality helpers exported | `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `#hireMarketPoolSize`, `#hireSurgeMultiplier` | source-verified | Pass |
| Headcount and duplicate-id guards; `OWNER_SPAN_OF_CONTROL = 10` | `labor.ts` lines 331–336 check `max`; `engine/delegation.ts:33` | source-verified | Pass |
| Candidate-derived skill/reliability; caller wage/skill bounds ignored | `lat.md/remediation-state.md` wave 1: direct foreman hiring and promote_worker, candidate-derived skill/reliability, caller wage/skill bounds | source-verified | Pass |
| Resignation risk and morale | `src/farmbench/engine/crew-morale.ts#resignationRisk` | source-verified | Pass |
| Immediate wage/comp ledger cost | `engine/labor.ts#settleWorkerPay` line 169; `tools/registry/labor-payroll.ts` | source-verified | Pass |

## Trace

- **Public tools:** `get_hire_market`, `hire_worker` (market index or explicit role/skill/wage/certifications), `fire_worker`, `promote_worker`, `get_worker_performance`.
- **Availability:** `hire_worker` is provider-visible in M/A when labor domain active; `rest_until_fit` dispatcher-owned.
- **Handler:** candidate pool derived from seed/market; explicit caller role/skill/wage values are bounded or echoed as ignored; headcount cap checked before mutation.
- **Engine mutation:** `state.labour.workers` append, wage/skill/morale fields, ledger cost on payroll settlement.
- **Night caller:** worker reliability/performance Night passes in `labor-system.ts`.
- **Observation:** `get_hire_market` rows with candidates; readiness view reports role/skill/fatigue/certifications.
- **Ledger/NAV:** wages accrue and settle through payroll; comp premium charged at Night.

## What works

Hiring is engine-authoritative: candidate quality comes from the market, caller-supplied skill/wage above the band cannot create a super-worker, and the 10-hand cap is enforced before mutation. A foreman can be hired directly or promoted later (`promote_worker`), so a deep org is reachable.

## What is broken or missing

Onboarding ramp and resignation risk are computed but not published as a coherent "hire risk" readout; an agent can hire a candidate that resigns before a major job with no advance warning. Workers' comp premium is charged in `labor.ts#settleWorkerPay`, but the hire result does not state the incremental comp cost. No runtime probe verified that 10 hands can be hired within a 365-day budget.

## Fix

Add `expectedOnboardingDays`, `resignationRisk` and `weeklyCompCostCents` to each `get_hire_market` row and the `hire_worker` result.

## Regression scenarios

- **Positive:** hiring with a market index creates a worker with candidate-derived skill and one accrued wage record.
- **Negative:** an 11th hire or a duplicate id returns a specific code with no worker or cash mutation; an out-of-band skill/wage is echoed in `ignoredArgs`.
