# Stage 3 — Skills, certifications and training

**Gate:** `workerSkillFactor` and skill ≥ 0.5 gate haul assignment; `trainWorker` can raise a driver to the threshold; `attemptCertification`/`CERT_EXAM_IDS` can grant a real CDL persisted on `WorkerState`; `FARM_CDL_EXEMPT_MILES = 150` is applied to distance so an exemption is valid only inside the radius; a caller cannot forge CDL status.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `workerSkillFactor` live and feeds settlement | `src/farmbench/engine/workforce.ts:1189-1209` reads skill, `performanceScore` and fatigue; called by harvest/settlement paths | source-verified |
| Skill ≥ 0.5 haul floor | `scheduler/index.ts:200,374`, activation `registry-work-order-activation.ts:404-415` | source-verified |
| `trainWorker` raises skill +0.1 | `src/farmbench/engine/labour-management.ts:507-535`, exposed at `labor-training.ts:22-164` with $125 ledger charge | source-verified |
| Real CDL exam persisted | `CERT_EXAM_IDS` includes `cdl` (`workforce.ts:1180-1187`); `attemptCertification` (`:1032-1176`) grants `certifications` on `WorkerState`, raises skill +0.1, charges 6,000c on `labour.cert` seeded stream | source-verified |
| Certification cannot be declared at hire | `labor.ts:499-515`; `train_worker` with a cert routes through the paid exam (`labor-training.ts:64-114`) | source-verified |
| Exam failure has retry cooldown, once-key | `CERT_RETRY_COOLDOWN_DAYS = 7`, `MAX_CERT_ATTEMPTS = 12`, `nextAttemptDay` seam (`workforce.ts:61-62,1057-1079,1123-1144`) | source-verified |
| Exemption radius applied to distance | `haulWithinCdlExemption` uses `haulMilesForKm(distanceKm) <= exemptMiles` (`task-assignments.ts:292-309`); gate uses `FARM_CDL_EXEMPT_MILES` or bounded seam | source-verified |
| Seam radius cannot be widened | `SEAM_CDL_EXEMPT_MILES_MAX = 149` (`invariants-foundation.ts:30,479-480`), caller `cdlExemptMiles` ignored at hire (`labor.ts:580-583,665-667`) | source-verified |
| CDL requirement unreachable in normal play | `HAUL_DISTANCE_KM` max 42 km ≈ 26 mi (`task-assignments.ts:276-289`) → `cdlRequired` always false at 150 mi → **LOG-02** | source-verified |
| Specialty assignment is the real gate | `setWorkerSpecialty` requires skill ≥ 0.6 for `machine_operator` (`workforce.ts:990-1010`); `SPECIALTY_FOR_OPERATION.haul = machine_operator` → a 0.5 driver is blocked → **LOG-04** | source-verified |

## Complete trace

- **Public tool/action + schema:** `train_worker` (`certification`/`cert` optional, hands off to exam); `manage_workforce` actions `specialty`, `certify`, `hire` (with optional `specialty`), `status`.
- **Registration/availability:** `laborTrainingToolEntries` order 95; `workforceToolEntries` order 98.1; both domain `labor`, phase `M/A/E`, provider-visible.
- **Handler:** `trainWorker` (+0.1 skill); `attemptCertification` (seeded bernoulli on `labour.cert`, fee, cooldown, skill gain, certification stamp).
- **Engine mutation:** `state.labour.workers[].skill` and `.certifications`; `state.workerSeams[].certAttempts/nextAttemptDay`; ledger fee.
- **Scheduler/Night caller:** `operatorQualifiedForOperation` reads `worker.certifications` and skill at bind/tick; `advanceWorkerPerformanceNight` folds reviewed work into `performanceScore`.
- **Persisted state & invariants:** certifications on `WorkerState`, attempts on seam; `invariants-foundation.ts` bounds seam fields and cert collections.
- **Observation/alert:** crew readiness publishes `certifications`, `certAttempts`, `nextAttemptDay`, `specialty`, `minSkill`, `qualifiedOperations` (`observe-views.ts:4699-4746`).
- **Ledger/NAV settlement:** training $125 to `professional_fees`/`cash`; exam 6,000c to `professional_fees`/`cash` (fee committed even on fail).
- **Exact symbols:** `workerSkillFactor`, `trainWorker`, `CERT_EXAM_IDS`, `attemptCertification`, `setWorkerSpecialty`, `WORKER_SPECIALTIES`, `haulWithinCdlExemption`, `FARM_CDL_EXEMPT_MILES`.
- **Evidence class:** source-verified.

## Assessment

**Pass** for skill/training/certification mechanics and anti-forgery. **LOG-02** and **LOG-04** remain open: the earned CDL has no practical use in normal play, and the real haul gate is the 0.6 `machine_operator` specialty rather than the advertised 0.5 skill.
