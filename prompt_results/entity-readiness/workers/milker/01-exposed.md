# Stage 1 — Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specialty exists with exact label/floor | `WORKER_SPECIALTIES.milker = { label: 'Milking and parlor care', minSkill: 0.5 }` (`src/farmbench/engine/workforce.ts:39-46`) | source-verified |
| Specialty is not a role string | `WorkerRole = operator|field|livestock|logistics|foreman` (`src/farmbench/engine/labour-management.ts:122-128`); `hire_worker` rejects other roles (`src/farmbench/tools/registry/labor.ts:343-356`); no `milker` wage band (`ROLE_WAGE_BAND`, `labour-management.ts:133-139`) | source-verified |
| Parlour operation mapped to specialty | `SPECIALTY_FOR_OPERATION.milking = 'milker'` (`src/farmbench/engine/scheduler/index.ts:248-269`) | source-verified |
| Single `manage_workforce` entry | `workforceToolEntries` = one entry, order 98.1, `domain: 'labor'`, `action: 'manage_workforce'`, `phase: 'M/A/E'` (`src/farmbench/tools/registry/workforce.ts:33-42`); registry throws on duplicate names (`lat.md/tools.md`) | source-verified |
| Schema admits assignment arguments | generated key set for `manage_workforce` includes `action`, `workerId/worker_id`, `specialty`, `certification/cert`, `assignees`, `intervalDays`, `dutyId`, `limitCents` (`src/farmbench/tools/input-schema-fallbacks.json`); no hand-written schema, fallback closed with `additionalProperties: false` (`registry.ts#fallbackInputSchema`) | source-verified |
| Provider-visible, not placeholder | no `placeholder: true`/`available` gate on the entry; `availableToolsForState` admits it in M/A/E without domain prerequisites (`registry.ts:1054-1088`) | source-verified |
| Exported schema limitation | no `list_specialties` action; description names only `spray_hand`/`machine_operator`, so the `milker` id is expressible but not discoverable — MILK-05 | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce` with `action: 'specialty'`, `workerId` (alias `worker_id`), `specialty` (string). Generated fallback schema: closed object, `action` plus shared keys, `dry_run` not applicable (domain `labor` is a dry-run domain — `lat.md/tool-domains.md`, `registry.ts#DRY_RUN_DOMAINS`). The `hire` action can also set `specialty` in the same call (`registry/workforce.ts:53-90`).
- **Registration and availability:** `workforceToolEntries` spread into `TOOL_REGISTRY`, sorted once; phase `M/A/E`, domain `labor`; no `available` predicate; `availableToolsForState` filters by `isAgentAdmitted`, `available`, `prerequisite` (none here), external-labor policy (only `hire_contractor`), and livestock-only names (not applicable).
- **Handler:** `manage_workforce.invoke → case 'specialty'` (`registry/workforce.ts:213-234`) → `engine/workforce.ts#setWorkerSpecialty`; `case 'status'` (`:235-261`) reads the seam and publishes `specialty`, `minSkill`, `skill`, `certAttempts`. `case 'certify'` (`:262-283`) → `attemptCertification`.
- **Engine mutation:** `setWorkerSpecialty` refuses `UNKNOWN_WORKER`, `WORKER_NOT_EMPLOYED`, `VALIDATION_ERROR` (unknown id) and `SKILL_TOO_LOW` (`worker.skill < WORKER_SPECIALTIES[specialty].minSkill`); on success writes `upsertWorkerSeam(state, { workerId, ...seam, specialty })`. No `milker` role is created; the underlying worker role/wage band is untouched.
- **Scheduler/Night caller:** none for the assignment itself; the specialty is *consumed* by `operatorQualifiedForOperation(state, id, 'milking')` (`scheduler/index.ts#operatorQualifiedForOperation`, via `SPECIALTY_FOR_OPERATION[operation]`), called from `collect` (`registry-livestock.ts:1376`) and readiness/dairy status readouts (`observe-views.ts:4729-4733`, `animal-care.ts:2338`).
- **Persisted state and invariants:** `WorkerSeamState.specialty` (`foundation-seams.ts:418-419`) on `FarmState.workerSeams`; `invariants-extra.ts:1792-1799` validates the id is a known specialty. `WorkerState` has no specialty (MILK-01); no invariant ties seam to employed worker or skill floor.
- **Observation/alert:** `buildObservation` readiness rows publish `specialty`, `minSkill` indirectly via `status`, `specialtyNote` for stockperson only, `qualifiedOperations`, `parlorQualified` (`observe.ts:1789-1794`, `observe-views.ts:4698-4746`). `parlourCrew` publishes `qualifiedCrew`, not the specialty id (`observe-views.ts:5347-5379`).
- **Ledger/NAV settlement:** assignment is costless (`data: { id: workerId, costCents: 0 }` in `setWorkerSpecialty`); no ledger posting and no direct NAV line. Worker wages later flow through the hired role band (Stage 6).
- **Exact symbols:** `WORKER_SPECIALTIES`, `isWorkerSpecialtyId`, `setWorkerSpecialty`, `workforceToolEntries`, `TOOL_REGISTRY`, `availableToolsForState`, `fallbackInputSchema`, `WorkerSeamState`.
- **Evidence class:** source-verified throughout; no runtime probe.

## Section-3 stages covered

Stage 1 (identity/definition/assignment) — present and exactly as specified; Stage 3 (not a role string / no separate band) — present; Stage 11 (specialty visibility) — present via readiness, not via parlour crew.

## Assessment

**Pass** for exposure: one registry entry, correct phase/domain, provider-visible, schema admits `specialty`, no shadow registration and no `milker` role. Downgraded note only: MILK-05 (Low) — the provider surface does not *discover* the milker id or its 0.5 floor.
