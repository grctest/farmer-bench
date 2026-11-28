# Stage 1 — Hiring — large-crew farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent uses `get_hire_market`/`hire_worker` (market index or explicit role/skill/wage/certifications) and `fire_worker`, respecting the 10-hand cap, surge pricing, onboarding and morale.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `get_hire_market`, `hire_worker`, `fire_worker`, `promote_worker` | `tools/registry/labor.ts#laborToolEntries`, `tools/registry/workforce.ts` | one registration per tool | source-verified |
| Candidate quality | `engine/labour-management.ts#hireMarketCandidate`, `#hireMarketPoolSize`, `#hireSurgeMultiplier` | candidate-derived skill/reliability | caller wage/skill bounded | source-verified |
| Morale | `engine/crew-morale.ts#resignationRisk` | live Night/current owner | surge/onboarding costs | source-verified |
| Guards | headcount 10-hand cap, duplicate ids | enforced in hire handler | immediate ledger cost | source-verified |
| Ledger | `engine/labor.ts#settleWorkerPay` | payroll Night | one posting per worker-day | source-verified |

## Trace

- **Exposed / reachable:** direct foreman hire and `promote_worker` both registered; requires cash and run-config external labor enabled.
- **Executed / effective:** hire mutates payroll/roster with candidate-derived quality; no caller-forged skill.
- **Observable / recoverable:** market shows candidates and surge; rejection codes specific.
- **Settled / durable:** immediate ledger cost; payroll state survives Night.
- **Repeatable:** repeat hires respect cap and cash.

## What works
Candidate-derived skill/reliability, surge/onboarding costs and headcount guards are live (wave-1 remediation).

## What is broken or missing
No hiring-stage finding.

## How to fix
None required.
