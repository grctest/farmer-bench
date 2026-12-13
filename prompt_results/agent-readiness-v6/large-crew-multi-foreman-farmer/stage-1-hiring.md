# Stage 1 - Hiring

Question: can the agent hire from the market or with explicit terms, fire, absorb onboarding/surge costs and see morale/training/resignation/comp, with the 10-hand cap, unique ids, candidate-derived quality, wage bands and immediate ledger cost enforced?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Hire market | `get_hire_market` | seeded pool, surge, candidates | `src/farmbench/tools/registry/labor.ts:900-960`; `labour-management.ts:614-760` |
| Pool size | seeded 12-16 off peak, 6-9 peak | `hireMarketPoolSize` | `labour-management.ts:619-653` |
| Candidate quality | seeded skill/reliability/wage ask | `hireMarketCandidate` | `labour-management.ts:717-770` |
| Surge pricing | per season phase | `hireSurgeMultiplier` | `labour-management.ts:614-616`, `:682`, `:705` |
| Hire | `hire_worker` | role/skill/wage/certs/index | `src/farmbench/tools/registry/labor.ts:316-700` |
| Headcount cap | 10 employed | `OWNER_SPAN_OF_CONTROL` | `labor.ts:331-342`; `delegation.ts:35-36` |
| Duplicate id | handler | `DUPLICATE_WORKER` | `labor.ts:640-655` |
| Wage band | handler | catalog band clamp + `WAGE_OUT_OF_BAND` | `labor.ts:459-485` |
| Certifications | handler | refused at hire, earned by exam | `labor.ts:500-520` |
| Reliability | handler | bounded 0.6-0.98, capped by candidate | `labor.ts:525-560` |
| Hiring cost | ledger | surge × reliability cost posted immediately | `labor.ts:600-700` |
| Fire | `fire_worker` | labor registry | `src/farmbench/tools/registry/labor.ts` |
| Resignation | engine | `resignationRisk(fatigue, payLate)` | `src/farmbench/engine/crew-morale.ts:13-16`; `labor-system.ts:908`; `worker-performance.ts:392` |
| Onboarding | capacity | `onboardingHoursFactorForWorker` | `scheduler/capacity.ts:371-377` |

## What works

- Hiring draws from a seeded market; a named index binds that candidate's skill and reliability, and a declared skill above the market ceiling is echoed as ignored. Wage is clamped to the published band and certified credentials cannot be declared at hire.
- The 10-hand headcount cap and duplicate worker id are refused before state mutation, and the hiring cost is posted immediately (surge and reliability priced in).
- Onboarding reduces effective crew hours for low-skill hires, and fatigue/late pay raise resignation risk, which the Night labour pass consumes.
- Firing and promotion are separate tools, and the crew hint describes hiring as optional.

## What is broken or missing

- **Hiring quality is seeded, not merit-based**, so an agent can only pick a slot; that is by design but makes "candidate-derived quality" opaque beyond the market read.
- **Wage bands are catalog-driven and the caller may pick any wage in band**, so the agent can overpay without penalty; no efficiency check exists.
- **Hiring cost is cash-only** and can drive cash negative? No - it refuses with `INSUFFICIENT_FUNDS` when cash is below the cost (`labor.ts:622-632`), which is correct.
- **`fire_worker` effects (severance, morale hit, worker id reuse) were not traced.**

## Verdict for this stage

Functional for the core hire path with strong guards; firing/severance is untraced.

## Fixes

- Publish candidate provenance (skill, reliability, ask) in the hire result and trace `fire_worker`'s ledger/morale effects in a test.

## Regression scenarios

- Positive: hiring market slot 2 stores that candidate's skill/reliability and posts the surge-priced cost once.
- Negative: an 11th hire returns `HEADCOUNT_EXCEEDED`; a duplicate id returns `DUPLICATE_WORKER`; a declared certification is refused.
