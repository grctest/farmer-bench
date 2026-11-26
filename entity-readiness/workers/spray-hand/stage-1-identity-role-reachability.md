# Stage 1 — Identity, role and reachability

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**; all claims below are `source-verified` unless a row says otherwise.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `hire_worker` `src/farmbench/tools/registry/labor.ts:94-100`; `manage_workforce` `src/farmbench/tools/registry/workforce.ts:30-39`; fallback keys `src/farmbench/tools/input-schema-fallbacks.json` → `manage_workforce` = `[action, task, chore, duty, herdId, herd_id, assignees, workerId, worker_id, intervalDays, dutyId, duty_id, limitCents, limit_cents, specialty, certification, cert]` | Both tools provider-visible; `manage_workforce` admits `action=specialty` and `action=certify` | source-verified |
| Registration / availability predicate | `TOOL_REGISTRY` `src/farmbench/tools/registry.ts:380-429`, `providerVisibleTools` `:520-522`, `availableToolsForState` `:498-517`; `hire_worker.available = externalLaborAllowed` `labor.ts:98` | One entry per name; duplicate names throw at `TOOL_BY_NAME` `:432-441`; `manage_workforce` has no availability predicate | source-verified |
| Handler | `workforceToolEntries` `workforce.ts:40-174` (`specialty` `:127-148`, `certify` `:149-170`); `hire_worker` invoke `labor.ts:101-374` | Real dispatch; `specialty` → `setWorkerSpecialty`, `certify` → `attemptCertification` | source-verified |
| Engine mutation | `WORKER_SPECIALTIES.spray_hand = {label:'Crop-protection application', minSkill:0.6}` `src/farmbench/engine/workforce.ts:28-33`; `setWorkerSpecialty` `:504-523`; `hireWorker` `src/farmbench/engine/labour-management.ts:21-26`; WorkerState `src/farmbench/engine/labor.ts:19-56` | Distinct specialty with the exact label/minSkill; specialty is a **worker-seam** field (`upsertWorkerSeam`), not a WorkerState field (`WorkerState` has `role: string`); `hire_worker` rejects `role='spray_hand'` (`labor.ts:107-121`) | source-verified |
| Scheduler / Night caller | `availableOperatorIds` `src/farmbench/engine/scheduler/index.ts:1167-1177`; `operatorQualifiedForOperation` `:239-307` | Fleet/crew slots derive from `state.labour.workers`; specialty gate only applies when a seam specialty is set (`:268-274`) | source-verified |
| Persisted state + invariants | `WorkerState.id` unique check `labor.ts:324-342` (`DUPLICATE_WORKER`); `upsertWorkerSeam` `task-assignments.ts:587-602`; `assertStandingDutiesState` / `assertSprayerHygieneState` `src/farmbench/engine/state/invariants.ts:110-111` | Unique worker IDs enforced; seam bounds enforced | source-verified |
| Observation / alert | `CrewReadinessObservation` `src/farmbench/engine/observe.ts:732-752`; `readiness.crew` `:1514-1518`; `crewHint` `observe.ts:1752` | Agent sees role, skill, fatigue, certifications, qualifiedOperations; `manage_workforce` has no `hire` action (separate `hire_worker`) | source-verified |
| Ledger / NAV settlement | Hiring cost posting `labor.ts:299-323` + `361-374`; `pay_payroll` `src/farmbench/tools/registry/labor-payroll.ts:18-158` | Hire posts once to `labor`/`cash` | source-verified |

## Full trace

- **Public tool/action + schema.** `manage_workforce action=specialty` with `{workerId, specialty:'spray_hand'}`; `action=certify` with `{workerId, certification:'sprayer_applicator'|'wps_handler'}`. `hire_worker` is a separate tool with `role` restricted to `operator|field|livestock|logistics|foreman`.
- **Registration/availability.** `TOOL_REGISTRY` is built once, sorted, duplicate-checked; `hire_worker` is gated by `externalLaborAllowed`; `manage_workforce` is ungated (always advertised in M/A/E).
- **Handler.** `manage_workforce` `specialty` calls `setWorkerSpecialty` (skill floor check); `certify` calls `attemptCertification`. `hire_worker` verifies skill 0.3–2, wage band, shift hours, unique id, and **accepts caller-supplied `certifications`** limited to membership in `CERT_EXAM_IDS` (`labor.ts:202-222`).
- **Engine mutation.** Worker is a `WorkerState` with unique `id`, `role`, `skill`, `certifications`; specialty lives in `workerSeams[].specialty`. `workerAvailable` gates employment, injury, fatigue <90 and hours ≤ shiftHours × 1.5 (`labor.ts:191-198`); it does not collapse spray_hand into a generic field worker, but it also never reads the specialty.
- **Scheduler/Night caller.** `availableOperatorIds` and `operatorQualifiedForOperation` filter/qualify operators; both certs are required at activation for a hired hand (stage 3). No alias maps `spray_hand` to `machine_operator`.
- **Persisted state + invariants.** Worker identity and certs survive ticks (`labour.workers`); seam bounds checked by `assertStateInvariants`.
- **Observation/alert.** `readiness.crew` publishes role/skill/fatigue/certs/qualifiedOperations. No `hire` verb inside `manage_workforce` (SH-16).
- **Ledger/NAV.** Hiring cost posts once; no NAV asset is created by hiring a person (wages payable are a cash liability via payroll settlement).

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Unique provider-visible registration; schema admits specialty/certify actions |
| Reachable | Partial | Role reachable via `field`/`operator` + `specialty`, but not hirable as `spray_hand`; certs forgeable at hire (SH-02, SH-04, SH-16) |
| Executed | Pass | Real handlers and mutations |
| Effective | Partial | Specialty is stored but not required to bind spray work (SH-04) |
| Observable | Pass | `readiness.crew` discloses everything needed |
| Settled | Pass | Hire cost posted, worker state persists |
| Repeatable | Not re-probed | No dispatcher run authorized |

## Stage verdict

**Partially functional.** The identity and minimum skill are exactly as specified and the worker is reachable, but `spray_hand` is a seam specialty rather than a hirable role and is not consumed by the spray binding gate; caller-supplied hire-time certifications bypass the exam path.
