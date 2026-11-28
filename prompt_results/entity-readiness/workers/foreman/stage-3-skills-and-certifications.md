# Stage 3: Skills, certifications and training

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Specialties/skill floor | `WORKER_SPECIALTIES` (`workforce.ts:29-37`), `workerSkillFactor` (`:1114`) | source-verified | published floors consumed by scheduler |
| Starting skill | `hire_worker` validates skill 0.3–2 and market ceiling (`tools/registry/labor.ts:366-400`) | source-verified | foreman skill persisted on `WorkerState` |
| Training | `trainWorker` (`labour-management.ts:514`), `TRAINING_SKILL_GAIN = 0.1` (`:117`) | source-verified | increases skill on employed worker |
| Certification exams | `attemptCertification` (`workforce.ts:957`), `CERT_EXAM_IDS` (`:1104`) | source-verified | earned only; hire-time declaration rejected (`tools/registry/labor.ts:481-497`) |
| Spray/wps gate | `scheduler/index.ts:178-184,372-377` | source-verified | both certs required for hired spray operators |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `manage_workforce` (`tools/registry/workforce.ts:37`) and `hire_worker` are the only skill/cert surfaces. |
| Reachable | Hired foreman exists; cert exams charge a seeded 6,000c fee. |
| Executed | Dispatcher → `attemptCertification`/`trainWorker` → persisted `WorkerState`/seam. |
| Effective | Skill gates for allowed chores and review competence use persisted values; no spurious cert bypass. |
| Observable/recoverable | `get_worker_exposure`/readiness view publishes role, skill, fatigue, certs; `manage_workforce` actions named. |
| Settled/durable | Skill/cert state on `WorkerState` persists through Night. |
| Repeatable/economical | Deterministic exam draw; no run executed. |

## Stage-specific trace

`operatorQualifiedForOperation` requires `SPRAY_REQUIRED_CERTIFICATION` (`sprayer_applicator`) and `WPS_REQUIRED_CERTIFICATION` (`wps_handler`) for hired spray operators (`scheduler/index.ts:372-377`), but foremen are additionally blocked from spray/harvest by `foremanCanAssignOrder` (`:308`) — so a foreman cannot use earned spray certs to bypass the blocklist. `attemptCertification` charges the exam on the `labour.cert` stream (`workforce.ts:957`).

## Stage findings and fixes

No stage-specific finding. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: `manage_workforce` with `certify` earns a sprayer_applicator cert on a hired worker after a passing seeded roll.
- Negative: declaring `certifications` at hire returns `VALIDATION_ERROR` with `enablingTool: 'manage_workforce'`.
- Probe status: **not run**.
