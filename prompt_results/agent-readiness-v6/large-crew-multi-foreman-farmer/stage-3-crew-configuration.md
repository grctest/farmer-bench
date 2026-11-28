# Stage 3 — Crew configuration — large-crew farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent sets rosters/spend limits/specialties/certifications, trains, sets autonomy policies, coaches, warns, reads performance and buys PPE.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `manage_workforce roster/spend_limit/specialty/certify/gaps/run_round`, `train_worker`, `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`, `buy_ppe` | `tools/registry/workforce.ts#workforceToolEntries`, `tools/registry/labor.ts`, `engine/labour-compliance.ts#buyPPE` | one registration per group | source-verified |
| Engine | `engine/workforce.ts#setWorkerSpecialty`, `#attemptCertification`, `#setSpendLimit`, `#setStandingDuty`, `#advanceStandingDuties`, `#workerSkillFactor` | paid exams, authority, skill-weighted work | source-verified |
| Performance | `engine/worker-performance.ts#advanceWorkerPerformanceNight`, `#setAutonomyPolicy`, `#delegationQuality`, `#DEFAULT_PERFORMANCE_SCORE` | live Night caller; separate signals | source-verified |
| Conduct | `runner/conduct.ts#deriveConductProfile` | quality/attendance/review separate, once per task | source-verified |
| Safety | `buy_ppe` | coverage affects compliance | source-verified |

## Trace

- **Exposed / reachable:** all config tools registered and gated on employed workers.
- **Executed / effective:** paid exams and authority have real Night/scheduler effects; skill weights work; PPE affects safety gate.
- **Observable / recoverable:** roster gaps visible; rejection codes name enabling tools.
- **Settled / durable:** standing duties execute in Night; postings reconcile.
- **Repeatable:** reconfiguration works; guard paths fail safely.

## What works
Standing duties, certifications and skill-weighted work reach real Night/scheduler effects (not roster-only labels).

## What is broken or missing
No crew-configuration-stage finding. Autonomy decision visibility tracked at CRE-05 (stage 5).

## How to fix
See CRE-05.
