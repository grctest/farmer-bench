# Stage 3 — Skills, certifications, and training

**Stage verdict:** Partially functional. Skill floors and `workerSkillFactor` are live in assignment and harvest settlement, and the exam path is a real paid seeded roll — but `hire_worker` grants the same credentials for free by declaration (FW-03). Certificates do **not** bypass the foreman blocklist.

## What the stage must do

A foreman needs sufficient skill for allowed tasks and review competence for `taskReviewScore`. `WORKER_SPECIALTIES` and `workerSkillFactor` must apply, `hireWorker`/`trainWorker` set starting skill, `attemptCertification`/`CERT_EXAM_IDS` must not spuriously grant sprayer/WPS certs that would bypass `FOREMAN_BLOCKED_OPERATIONS`, and skill gates must be real and visible before assignment.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `WORKER_SPECIALTIES` publishes closed specialties with skill floors; `setWorkerSpecialty` enforces the floor | `engine/workforce.ts:28-41,504-523` | source-verified |
| `workerSkillFactor` is live in chore planning and crop settlement | `engine/workforce.ts:650-661`; `tools/registry/labor.ts:851`; `engine/crop-completion.ts` (2 callers) | source-verified |
| Hire sets starting skill from a seeded market candidate or bounded explicit value; `trainWorker` adds +0.1 | `tools/registry/labor.ts:146-169,324-337`; `engine/labour-management.ts:469-496` | source-verified |
| `attemptCertification` charges 6,000¢, rolls `bernoulli` on `labour.cert`, grants skill + cert only on pass | `engine/workforce.ts:47-50,529-639` | source-verified |
| `CERT_EXAM_IDS` includes sprayer_applicator, wps_handler, cdl, equipment_training | `engine/workforce.ts:642-647` | source-verified |
| `hire_worker` accepts caller-declared certs from the same set with no exam/fee/roll | `tools/registry/labor.ts:202-222,324-337` | source-verified |
| Certs do NOT bypass the blocklist: `foremanCanAssignOrder` is unconditional on manager role | `engine/delegation.ts:303-309,475-477` | source-verified |
| Skill gates are enforced with `INSUFFICIENT_SKILL` + `{skill,required}`; per-chore floors not in observation | `engine/task-assignments.ts:709-719`; `observe.ts:733-752` | source-verified |
| Runtime exam pass/fail or hire-with-cert round-trip | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `hire_worker` exposes `skill`, `index`, `certifications`/`certs` and `seasonPhase` through its generated schema (`tools/registry/labor.ts:94-100`; `input-schema-fallbacks.json` `hire_worker`). `train_worker` (domain `labor`, `tools/registry/labor-training.ts:26`) calls `trainWorker` (`:112`). `manage_workforce` action `certify` calls `attemptCertification` (`tools/registry/workforce.ts:149-152`), and actions `specialty`/`spend` call `setWorkerSpecialty`/`setSpendLimit` (`:118-130`). Generated fallbacks admit `workerId`/`worker_id`, `certification`, `specialty` via `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-443,574-589`).

**Registration / availability predicate.** Single registrations; duplicate names throw at `tools/registry.ts:432-441`. `hire_worker` gated by `externalLaborAllowed` (`labor.ts:98`); `manage_workforce` and `train_worker` have no extra state predicate but their handlers require an employed worker. Provider visibility via `registry.ts:520-522,586-599`.

**Handler.** Hire skill/cert validation at `labor.ts:159-169` and `:202-222`; the exam handler charges and rolls at `workforce.ts:550-607`; specialty floor at `:512-516`; `train_worker` at `labor-training.ts:112`.

**Engine mutation.** `WorkerState.skill` set at hire (`labor.ts:327`) and raised by `trainWorker` (`labour-management.ts:477-480`) and by a passed exam (`workforce.ts:610-624`). A passed exam writes a real safety certificate into `worker.certifications` (`:615-618`). A declaration at hire writes the same array with no exam (`labor.ts:333`).

**Scheduler / Night caller.** `operatorQualifiedForOperation` gates spray on both certs and gate specialty match for machine operations (`scheduler/index.ts:267-292`); `workerSkillFactor` scales chore effective hours at `labor.ts:851` and graded harvest settlement in `crop-completion.ts`. Night never grants certs; it ages training via `advanceWorkerPerformanceNight` (`labor-system.ts:593`) but that scores tasks, not exams.

**Persisted state + invariants.** Certificates live on `WorkerState.certifications` (`labor.ts:28`); exam attempts/cooldown on `WorkerSeamState.certAttempts` (`foundation-seams.ts`, `workforce.ts:544-548`), bounded by `MAX_CERT_ATTEMPTS = 12` (`workforce.ts:49`). `assertStateInvariants` validates worker ids and seam bounds (`invariants.ts:11`, `invariants-extra.ts`), and cert strings are constrained to `CERT_EXAM_IDS` only at the hire/schema boundary, not by the state invariant (FW-03).

**Observation / alert.** `readiness.crew` publishes each hand's `skill`, `certifications`, `performance.tier` and `qualifiedOperations` (`observe.ts:733-752`; `observe-views.ts:1920-1934`), so a caller can see nominal skill and which operations a worker can run. Per-chore `minSkill` (e.g. `parts_run` 0.5) is not published; the handler returns it on `INSUFFICIENT_SKILL` rejection (`task-assignments.ts:709-718`). Exam rejection data includes `passProbability`, `attempts` and `nextAttemptDay` (`workforce.ts:595-606`).

**Ledger / NAV settlement.** A paid exam posts `{professional_fees debit, cash credit}` of 6,000¢ (`workforce.ts:553-577`); hire posts its own cost (`labor.ts:361-377`). `postLedgerEntry` is the balanced single writer (`ledger.ts:132`); cash is recomputed from the ledger (`workforce.ts:574-577`). No cert mints cash. All `source-verified`; none `runtime-probed`.

**Exact source symbols.** `WORKER_SPECIALTIES` `workforce.ts:28`; `setWorkerSpecialty` `:505`; `attemptCertification` `:529`; `CERT_EXAM_IDS` `:642`; `workerSkillFactor` `:650`; `trainWorker` `labour-management.ts:469`; `TASK_KIND_SPECS` `task-assignments.ts:40`; `planChore` `:673`; hire cert validation `tools/registry/labor.ts:202`. All `source-verified`.

## Gate detail

- **Exposed:** pass — all three tools registered once with expressible worker/cert/specialty keys.
- **Reachable:** pass — hire visible in opening; exam requires cash ≥ 6,000¢ and a known product id, both reported specifically.
- **Executed:** pass — dispatcher routes to real mutation handlers; exam roll is seeded and bounded.
- **Effective:** partial — skill is live; credentials are dual-authority (exam vs free declaration), so advertised exam gating is materially misleading (FW-03). Blocklist is unaffected.
- **Observable and recoverable:** partial — skill/certs/qualified ops visible; per-chore floors only on rejection.
- **Settled and durable:** pass — skill/certs persist on `WorkerState`; exam fee posted once; no duplicate postings.
- **Repeatable and economical:** technical pass (retry cooldown bounded); economic Not verifiable.

## Findings touching this stage

FW-03 (High), FW-05 (Medium). See `findings-and-fixes.md`.
