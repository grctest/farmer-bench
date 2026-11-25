# Stage 3 — Crew configuration (large crew)

**Stage verdict:** Partially functional.

**Scope:** `manage_workforce roster/spend_limit/specialty/certify/gaps/run_round`, `train_worker`, `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`, `buy_ppe`; skill floors, seeded exams, spend authority, standing duties, safety coverage and roster gaps.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` (30), `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | source-verified | Configuration tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Employed-worker gate. |
| Handler | `src/farmbench/tools/registry/workforce.ts:152` (`attemptCertification`) | source-verified | Certification path. |
| Engine mutation | `src/farmbench/engine/workforce.ts#setWorkerSpecialty`, `#attemptCertification` (413), `#setSpendLimit`, `#setStandingDuty`, `#advanceStandingDuties`, `#workerSkillFactor` | source-verified | Bounded exams, authority, standing duties. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Standing duty/performance night passes. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState` | source-verified | Duty records bounded. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (`readiness`) | source-verified | Roster gaps visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/labour-compliance.ts#buyPPE` | source-verified | PPE costs post. |

## Positive path

Specialties, spend limits, certifications and standing duties persist and feed `workerSkillFactor`; certification exams charge a fee, are bounded by `MAX_CERT_ATTEMPTS`, and validate against `CERT_EXAM_IDS`.

## Negative / guard path

The prior arbitrary-certification bypass is closed in current source (`workforce.ts:422-433`). Standing duties that complete care are source-verified to persist `lastDoneDay`; whether they charge wages/fatigue was not probed, so no claim is made.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
