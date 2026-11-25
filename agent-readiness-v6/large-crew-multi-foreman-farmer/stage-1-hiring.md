# Stage 1 — Hiring (large crew)

**Stage verdict:** Partially functional.

**Scope:** `get_hire_market`, `hire_worker` by index or explicit role/skill/wage/certs, `fire_worker`, onboarding ramp, surge pricing, morale/training, resignation risk, workers' comp, 10-hand cap, duplicate ids, candidate-derived quality, wage bands and immediate ledger cost.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor.ts#laborToolEntries` | source-verified | Hire/fire tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash/round gate. |
| Handler | `src/farmbench/tools/registry/labor.ts:71` | source-verified | Hiring handler. |
| Engine mutation | `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `#hireMarketPoolSize`, `#hireSurgeMultiplier`, `src/farmbench/engine/crew-morale.ts#resignationRisk` | source-verified | Candidate-derived skill and surge. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`rollWorkerReliabilityNight`) | source-verified | Reliability runs nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState` (1101) | source-verified | Workforce records bounded. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | `readiness` view of hands. |
| Ledger / NAV / scoring | `src/farmbench/engine/labor.ts#settleWorkerPay` | source-verified | Wages post at Night. |

## Positive path

Direct foreman hiring, market hiring and `promote_worker` are reachable; skill/reliability derive from the market candidate and surge/onboarding costs post to the ledger.

## Negative / guard path

Headcount and duplicate-id guards are source-verified in the hire handler; no runtime claim is made. Certification exams are now bounded and state-gated (`workforce.ts#attemptCertification:422`), so the prior arbitrary-certification concern is closed.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
