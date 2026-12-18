# Stage 3 — Skills, certifications and training

**Verdict: Fully functional** [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| `workerSkillFactor` scales field work | Skill/performance/fatigue-derived multiplier applied to skill-sensitive harvest settlement; `workerId=null → 1` | `workforce.ts#workerSkillFactor:1190–1209` | source-verified |
| `trainWorker` raises skill from starting value | `skill + 0.1` capped at 2.0; `training.daysCompleted` persisted; certifications never granted by training | `labour-management.ts#trainWorker:508–535` | source-verified |
| Real cost and persisted gain | `train_worker` requires cash ≥ 12,500¢, posts `professional_fees`/`cash`, writes the improved worker; certification path charges 6,000¢ via `attemptCertification` | `tools/registry/labor-training.ts:54–150`; `workforce.ts#attemptCertification:1032+` | source-verified |
| `WORKER_SPECIALTIES` / `CERT_EXAM_IDS` relevant only where a field task needs them | Specialty floors gate machinery/spray/stock work; `scouting_transect`/`harvest_support` use only the 0.5 field floor; spray needs `sprayer_applicator` + `wps_handler` and `spray_hand` | `workforce.ts#WORKER_SPECIALTIES:39–45`, `#CERT_EXAM_IDS:1180–1187`; `task-assignments.ts:987–1005`; `scheduler/index.ts:328–355` | source-verified |
| `FIELD_WORK_MIN_SKILL = 0.5` consumed by scheduler | `if (worker.skill < FIELD_WORK_MIN_SKILL) return false` at operator binding; re-exported from scheduler index | `scheduler/index.ts:28,245,323` | source-verified |
| Performance feeds skill factor / review score | `workerSkillFactor` reads `seam.performanceScore`; `taskReviewScore` consumes performanceScore and delegation quality | `workforce.ts:1198`; `worker-performance.ts#taskReviewScore:86–106` | source-verified |

## Complete trace

- **Public tool / schema:** `train_worker` (`labor`, `train`, `M/A/E`) with `workerId`, optional `certification`/`cert`, `dry_run`; `manage_workforce action=certify` and `action=specialty`/`status` expose the exam and floors.
- **Registration / availability:** `laborTrainingToolEntries` and `workforceToolEntries` each registered once; no placeholder.
- **Handler / execution:** cash preflight → `trainWorker` (skill) or `attemptCertification` (seeded exam, retry cooldown, once-keyed fee) → ledger posting → state write; failures return `{state, code}` unchanged.
- **Engine mutation:** worker `skill`, `training.daysCompleted`, `certifications` on pass; seam `certAttempts`/`nextAttemptDay`; ledger + cash.
- **Scheduler / Night caller:** `advanceWorkerPerformanceNight` scores completed tasks into `performanceScore`; `workerSkillFactor` is consumed by harvest settlement; no separate scheduler caller needed for training itself.
- **Persisted state / invariants:** `labour.workers`, `workerSeams`, ledger; worker-id uniqueness invariant.
- **Observation / alert:** `CrewReadinessObservation.skill`, `certifications`, `certAttempts`, `nextAttemptDay`, `performance.score/tier`, `specialty`.
- **Ledger / NAV:** training 12,500¢ to `professional_fees`; exam 6,000¢ on the `labour.cert` stream; cash decreases; no NAV asset minted.
- **Evidence class:** source-verified.

## Notes / findings

None. The "certifications cannot be declared at hire" gate is enforced (`tools/registry/labor.ts:499–513`), closing the caller-forged-credential path.
