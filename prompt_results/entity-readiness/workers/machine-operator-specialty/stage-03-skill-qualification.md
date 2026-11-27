# Stage 3 — Skill, qualification and training

**Gate result: Exposed PASS · Reachable PASS · Executed PARTIAL · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL.**

The specialty catalogue and training/exam mechanics are real. The core advertised gate fails: `operatorQualifiedForOperation` uses a **0.5** skill floor for machine operations and only checks the worker's specialty **when one has been set**. An unspecialized 0.55-skill hired hand can therefore till, plant and harvest. The 0.6 floor is enforced only when *assigning* the specialty. No false spray/WPS gate is imposed on machine work. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `manage_workforce` action `specialty` / `certify` (`tools/registry/workforce.ts:127-170`) | `labor`, `M/A/E` | `workforceToolEntries` at `registry.ts:173` | fallback keys `action`, `workerId`/`worker_id`, `specialty`, `certification`/`cert` |
| `train_worker` (`tools/registry/labor-training.ts:26`) | `labor`, `M/A/E` | `laborTrainingToolEntries` at `registry.ts:172` | fallback keys include `workerId`, `certification`, `yearIndex` |
| `start_work_order` / `activate_work_order` (`tools/registry/scheduler.ts:272,291`) | `scheduler` | `schedulerToolEntries` at `registry.ts:133` | see stage 2 |
| `get_worker_performance` (`tools/registry/labor-performance.ts:111`) | `labor`, read-only | labor-performance group | exposes skill/performance/reliability |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_OPERATION` maps till, plant, fertilize, harvest, haul, transport_machine, roll, mulch, stone_pick, bale_straw, mow/rake/bale_forage, irrigate_run, construct → `machine_operator`; spray → `spray_hand` | `engine/scheduler/index.ts:208-228` (module-private const) | source-verified |
| No other specialty covers those machine operations | same map; grep shows no second mapping | source-verified |
| `operatorQualifiedForOperation` checks worker skill against `FIELD_WORK_MIN_SKILL = 0.5`, not 0.6 | `engine/scheduler/index.ts:205-206,263` | source-verified |
| Specialty is checked only when `seam?.specialty !== undefined` | `engine/scheduler/index.ts:264-274` | source-verified |
| `setWorkerSpecialty` enforces `WORKER_SPECIALTIES[specialty].minSkill` (0.6 for machine_operator) | `engine/workforce.ts:505-523` | source-verified |
| Training raises skill by +0.1, capped at MAX_WORKER_SKILL | `engine/labour-management.ts:468-496` (`trainWorker`); `tools/registry/labor-training.ts:26` | source-verified |
| Seeded certification exam charges fee, raises skill +0.1 on pass | `engine/workforce.ts:529-639` (`attemptCertification`) | source-verified |
| Skill modulates harvest settlement value | `engine/workforce.ts:650-661` (`workerSkillFactor`); `engine/crop-completion.ts:1147` | source-verified |
| Spray hand gates apply only to `spray`, not machine ops | `engine/scheduler/index.ts:286-292`; `tools/registry-work-order-activation.ts:216-252` | source-verified |
| Low-skill operator changes loss/breakdown risk | Partial: `slipForOperator` reduces productive hours (`scheduler/index.ts:200-201,591-602`); breakdown hazard is condition/hours based, **not** operator-skill based (`machinery.ts:200-211`) | source-verified |

## Full trace

1. **Public action:** `manage_workforce(action='specialty')` → `setWorkerSpecialty`; `train_worker` → `trainWorker`; `manage_workforce(action='certify')` → `attemptCertification`.
2. **Registration/availability:** all three are non-placeholder, `labor` domain, `M/A/E`; `get_worker_performance` read-only.
3. **Validation/normalization:** closed fallback schemas (`tools/input-schema-fallbacks.json`); `validateToolArgs` + `normalizeToolArgKeys` at invoke.
4. **Handler:** `workforce.ts#setWorkerSpecialty` (skill-floor check), `labour-management.ts#trainWorker`, `workforce.ts#attemptCertification` (seeded `labour.cert` draw, `postLedgerEntry` fee).
5. **Engine mutation:** `workerSeams[].specialty`, `worker.skill`, `worker.training`, `worker.certifications`; `ledger` + `finance.cashCents` on exam fee.
6. **Scheduler / Night caller:** `operatorQualifiedForOperation` (`scheduler/index.ts:239`) is invoked at activation re-check (`:516`, `:759`, `:772`, `:1044`, `:1293`) and in observe readiness (`observe-views.ts:1025,1933`); `advanceWorkerPerformanceNight` (`labor-system.ts:593`) folds task quality at Night.
7. **Persisted state + invariants:** `assertWorkerSeams` (`invariants-foundation.ts:390`) bounds `reliabilityScore`, `performanceScore`, `reviewThreshold`; worker `skill` bounded by `hire_worker` validation (0.3..2.0) and training cap.
8. **Observation / alert:** readiness view publishes `operatorQualified` per operation (`observe-views.ts:1025,1933`); a failed specialty assignment returns `SKILL_TOO_LOW` with the worker id.
9. **Ledger / NAV settlement:** exam fee posts `professional_fees`/`cash` (`workforce.ts:553-577`); training cost posts at `labor-training.ts` handler; skill reaches harvested lot value via `workerSkillFactor` (`crop-completion.ts:1147`) → sale through `sell_spot`/`sell_direct` → cash.

## Gaps carried to `findings-and-fixes.md`

- `F-01` — **High.** Require the mapped specialty and its 0.6 floor inside `operatorQualifiedForOperation`, and apply the same gate in `activateOperationWorkOrder`.
- `F-07` — caller-controlled hire skill bypasses the market-derived skill for a nominal operator.
- `F-11` (Low) — `SPECIALTY_FOR_OPERATION` is module-private; prompt premise that `TASK_KIND_SPECS` carries the field-operation specialty mapping is false (it is `SPECIALTY_TASK_REQUIREMENTS` at `task-assignments.ts:404-413`).
