# Stage 3 - Crew configuration

Goal: roster/spend-limit/specialty/certify/gaps/run-round, training, autonomy policy, coaching, warnings, performance readout, PPE - each moves a real effect.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_workforce` (`workforceToolEntries`), `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`, `buy_ppe` | committed-artifact |
| Reachable | pass | needs an employed hand; spend limit capped by `MAX_SPEND_AUTHORITY_CENTS` (10,000,000) | source-verified (`src/farmbench/engine/workforce.ts:68,891`) |
| Executed | pass | `attemptCertification` charges a seeded exam on `labour.cert`; `setStandingDuty` books a rotation materialised by the Night pass | committed-artifact |
| Effective | pass | a passed exam grants a real safety certificate and raises skill; `workerSkillFactor` prices skill into harvest settlement; `setAutonomyPolicy` gate is consulted by `advanceDelegationNight` | committed-artifact |
| Observable / recoverable | pass | `gaps` reads roster and overdue alerts; a failed exam commits fee + cooldown and must be invoked alone | committed-artifact |
| Settled / durable | pass | `assertStandingDutiesState` validates the seam; PPE lines bounded at 12 | committed-artifact |

## Trace

- Tools: `manage_workforce` (roster/run/gaps/spend/specialty/certify), `train_worker`, `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`, `buy_ppe`.
- Owner symbols: `src/farmbench/engine/workforce.ts#setWorkerSpecialty`, `#attemptCertification`, `#setSpendLimit`, `#setStandingDuty`, `#advanceStandingDuties`, `#workerSkillFactor`; `src/farmbench/engine/labour-compliance.ts#buyPPE`.
- Invariants: `assertStandingDutiesState`, delegation quality bounds.
- Ledger/NAV: exam fees, PPE.

## Findings

None confirmed.
