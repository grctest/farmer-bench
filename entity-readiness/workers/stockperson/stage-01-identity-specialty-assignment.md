# Stage 1 — Identity, specialty definition and assignment

**Verdict:** Partially functional. The specialty definition, skill floor, assignment tool and persistence are real; the advertised operational binding (`SPECIALTY_FOR_OPERATION` mapping stock-handling operations) does not exist. Technical support partial; economics not verifiable.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `manage_workforce` registered exactly once, domain `labor`, phase `M/A/E`, closed fallback schema admits `action`/`specialty`/`workerId`/`worker_id` | `src/farmbench/tools/registry/workforce.ts:30-36`; `registry.ts:173,380-441`; `input-schema-fallbacks.json` `manage_workforce` keys | source-verified |
| Reachable | Pass | No domain prerequisite or `available` predicate; reachable in interactive phases once a worker exists | `registry/workforce.ts:30-40`; `registry.ts:498-517` | source-verified |
| Executed | Pass | `action='specialty'` calls `setWorkerSpecialty`, which checks skill floor and persists | `registry/workforce.ts:127-148`; `engine/workforce.ts:505-523` | source-verified |
| Effective | Partial | Assignment persists and affects chore quality/procedure qualification, but no stock **operation** maps to the specialty | `engine/task-assignments.ts:404-428`; `engine/routine-husbandry.ts:99,116-132`; `engine/scheduler/index.ts:209-228` | source-verified |
| Observable + recoverable | Fail | Readiness view omits `specialty`; no tool surfaces the assigned specialty | `engine/observe.ts:733-752`; `engine/observe-views.ts:1917-1937` (SP-05) | source-verified |
| Settled + durable | Pass | `specialty` on `WorkerSeamState` is enum-validated by invariants and serialized in state | `engine/state/invariants-extra.ts:1130-1132`; `engine/workforce.ts:517-522` | source-verified |
| Repeatable + economical | Partial | Re-assignment works; no worker-specific or stockperson-specific wage/cost path exists to attribute economics | `engine/workforce.ts:505-523`; `catalog/data/labour/labour.json` wage bands | source-verified |

## Full trace

**Public tool / action and exact schema.** `manage_workforce` (`src/farmbench/tools/registry/workforce.ts:34`), domain `labor`, phase `M/A/E`, `action='specialty'`, arguments `action|verb`, `workerId|worker_id`, `specialty`. Provider-facing schema is the generated closed fallback (`registry.ts:392-397`, `input-schema-fallbacks.json` entry `manage_workforce`: `action, task, chore, duty, herdId, herd_id, assignees, workerId, worker_id, intervalDays, dutyId, duty_id, limitCents, limit_cents, specialty, certification, cert`). Dispatch validation uses the broad per-domain key set (`registry.ts:220-240,316-324`); snake/camel aliases are normalized at invoke (`registry-types.ts:276`, `dispatcher.ts:1387`).

**Registration / availability predicate.** `workforceToolEntries` is spread once into `orderedTools` (`registry.ts:90,173`); duplicate names throw at `TOOL_REGISTRY` construction (`registry.ts:432-441`). No `available` predicate and no `prerequisite` on the entry, so `availableToolsForState` (`registry.ts:498`) only phase-filters it. Provider visibility excludes only placeholders (`registry.ts:520`); this is not a placeholder.

**Handler.** `registry/workforce.ts:127-148` → `engine/workforce.ts#setWorkerSpecialty` (`:505`). Rejections: `UNKNOWN_WORKER`, `VALIDATION_ERROR` (unknown specialty id), `SKILL_TOO_LOW` (`:514-516`). Success writes `specialty` onto the worker seam via `upsertWorkerSeam` and returns `minSkill` from `WORKER_SPECIALTIES`.

**Engine mutation.** `WORKER_SPECIALTIES.stockperson = { label: 'Stock handling and health', minSkill: 0.5 }` at `engine/workforce.ts:30`; `isWorkerSpecialtyId` at `:39`. No hire path creates a `stockperson` role: `registry/labor.ts#hireWorker` restricts `role` to `operator|field|livestock|logistics|foreman` (`:107-115`). `upsertWorkerSeam` persists on `extendedSystems`/`workerSeams` (`:517-522`).

**Scheduler/Night caller.** None for assignment itself. The specialty is read at Night by `advanceStandingDuties`→`advanceDelegationNight` (`delegation.ts:241`) indirectly only through task work quality, and by `operatorQualifiedForOperation` (`scheduler/index.ts:239,264-274`) for field work orders.

**Persisted state + invariants.** `assertStateInvariants` (`state/invariants.ts:89`) calls `assertStandingDutiesState` (`state/invariants-extra.ts:1103,1130-1132`), which rejects an unknown `seam.specialty`. The seam is canonically omitted when absent (`workforce.ts:111-116`).

**Observation / alert.** `CrewReadinessObservation` (`observe.ts:733-752`) and its builder (`observe-views.ts:1917-1937`) publish `role`, `skill`, `fatigue`, `certifications`, `spendLimitCents`, `qualifiedOperations` (field work orders only), `morale`, `performance`, `managerId` — **not** `specialty` (SP-05). `manage_workforce(action='gaps')` returns duties/completions/overdue, not specialty.

**Ledger / NAV settlement.** Assignment itself is cost-free (`data.costCents: 0`, `workforce.ts:521`). Compensation flows from the hired worker role band at Night (`labor.ts#settleWorkerPay:125`; `labor-system.ts:865`); there is no stockperson wage band in `catalog/data/labour/labour.json` (bands: machinery, field, livestock, logistics).

**Exact source symbols.** `engine/workforce.ts#WORKER_SPECIALTIES:28`, `#isWorkerSpecialtyId:39`, `#setWorkerSpecialty:505`, `#CERT_EXAM_IDS:642`; `engine/labor.ts#WorkerState:19`; `tools/registry/workforce.ts#workforceToolEntries:30`; `tools/registry.ts#TOOL_REGISTRY:380`, `#availableToolsForState:498`, `#providerVisibleTools:520`, `#exportToolSchemas:586`; `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:209`, `#operatorQualifiedForOperation:239`; `engine/task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS:404`, `#specialtySkillFactor:419`; `engine/routine-husbandry.ts#ROUTINE_HUSBANDRY_SPECIALTY:99`, `#routineProcedureQualified:116`; `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16`.

**Evidence class.** All statements above are **source-verified** from current `src/`; no dispatcher probe was run, so reachability is established structurally, not by a live call.

## Findings

`SP-01` (High): no stockperson mapping in `SPECIALTY_FOR_OPERATION` and no stock work-order operations; `SP-05` (Medium): specialty absent from readiness observation. See [findings-and-fixes.md](findings-and-fixes.md).
