# Stage 1 — Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

**Section-3 stages covered:** 1 (identity/specialty definition), 3 (skills/certs surface), 5 (task assignment surface).

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Specialty definition | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` L39–45 — `stockperson: { label: 'Stock handling and health', minSkill: 0.5 }` | source-verified |
| Specialty is not a role | `src/farmbench/engine/labour-management.ts#WorkerRole` L123–128 (operator/field/livestock/logistics/foreman); `#ROLE_WAGE_BAND` L133–139 | source-verified |
| Care-task gates | `workforce.ts#SPECIALTY_FOR_CARE_TASK` L123–133 (vaccinate/deworm/foot_trim/vet/inspect/shear → stockperson); `#SKILL_REQUIRED_FOR_CARE_TASK` L103–112 (0.5) | source-verified |
| Chore gates | `src/farmbench/engine/task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS` L447–459 (night_check, lambing_watch, feeding_assist → stockperson) | source-verified |
| Work-order gate map | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` L248–269 — no stockperson key | source-verified |
| `manage_workforce` registration | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` L33–289 — one entry `name: 'manage_workforce'`, `domain: 'labor'`, `action: 'manage_workforce'`, `phase: 'M/A/E'` | source-verified |
| Workforce action set | `workforce.ts` registry L48–286: `hire`, `roster`, `spray_duty`, `run_round`, `gaps`, `spend_limit`, `specialty`, `status`, `certify` | source-verified |
| Related tools, one each | `registry/labor.ts#hire_worker` L314–320; `registry/labor-training.ts#train_worker` L26–31; `registry/labor-payroll.ts#pay_payroll` L19–22; `registry/labor-performance.ts#coach_worker/#warn_worker/#set_autonomy_policy/#get_worker_performance` L23/51/69/111; `registry/herd-health.ts#run_herd_diagnostic` L55–60; `registry/herd-work.ts#manage_herd_work` L92–96 | source-verified |
| Registry uniqueness/admission | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` L844–905 + `#TOOL_BY_NAME` L908–917 throws on duplicates; `#isAgentAdmitted` L962–964; `#providerVisibleTools` L968–970 | source-verified |
| Schema export | `registry.ts#exportToolSchemas` L1157–1171 from `providerVisibleTools()`; `normalizeToolArgKeys` (`registry-types.ts#normalizeToolArgKeys` L354) mirrors alias pairs | source-verified |

## Trace

- **Public tool/action:** `manage_workforce` with `action` aliases `action|verb`, `workerId|worker_id`, `specialty`, `task|chore|duty`, `assignees`, `intervalDays`, `herdId|herd_id`, `dutyId|duty_id`, `certification|cert`, `limitCents`, `fieldId|field_id`. Provider schema is generated from handler keys (`registry.ts#TOOL_REGISTRY` uses `fallbackInputSchema`/`withRequiredArgs` when no declared schema) and canonicalized; aliases collapse to one snake_case key for providers.
- **Registration/availability:** one `manage_workforce` entry in `orderedTools` (`registry.ts` L193). No `available` predicate is declared, so it is offered in M/A/E when the phase admits it; `isAgentAdmitted` drops placeholders only. `hire_worker` is gated by `available: externalLaborAllowed` (`registry/labor.ts` L318); `train_worker`, `pay_payroll`, performance tools and stock-health tools are M/A/E or `*`.
- **Handler:** `workforce.ts` registry switch (above); `hire` reuses the priced `hire_worker` handler and then calls `setWorkerSpecialty` (`workforce.ts` registry L53–91).
- **Engine mutation:** `workforce.ts#setWorkerSpecialty` L991–1011 validates `isWorkerSpecialtyId`, skill floor and employment, and writes `specialty` onto `WorkerSeamState` via `upsertWorkerSeam`.
- **Scheduler/Night caller:** `scheduler/index.ts#operatorQualifiedForOperation` L275–389 and `workforce.ts#careTaskBlocker` L277–305 consume the seam; `advanceStandingDuties` L693–852 is the Night consumer (wired in stage 3).
- **Persisted state/invariants:** `state/foundation-seams.ts#WorkerSeamState` L418–419 (`specialty`); `state/invariants-extra.ts` L1793–1794 rejects an unknown specialty; `state/invariants.ts` L97/156 invokes `assertStandingDutiesState`.
- **Observation/alert:** `observe.ts#CrewReadinessObservation` L1789–1794 publishes `specialty`, `stockChoresQualified`, `specialtyNote`; built in `observe-views.ts` L4571–4760.
- **Ledger/NAV:** `manage_workforce specialty`/`roster`/`status` post no cash at booking; costs post at execution (stages 3 and 6).
- **Exact symbols:** `WORKER_SPECIALTIES`, `setWorkerSpecialty`, `isWorkerSpecialtyId`, `SPECIALTY_FOR_CARE_TASK`, `SPECIALTY_TASK_REQUIREMENTS`, `SPECIALTY_FOR_OPERATION`, `workforceToolEntries`, `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`.
- **Evidence class:** source-verified (all rows).

## Assessment

**Pass** on the exposure gate. The specialty definition, closed vocabulary, skill floor, non-role status, single registration and schema plumbing are all present. Two disclosure gaps are recorded as findings, not gate failures: STK-02 (no work-order specialty map entry — stock binding is chore/care-only) and STK-05 (the tool surface does not publish the specialty catalogue; `manage_workforce` hire description names only `spray_hand` and `machine_operator`, omitting `stockperson`/`milker`). Both are visible to the agent through `specialtyNote` in observation (STK-02) and `lat.md` (STK-05), so discovery friction rather than inaccessibility.

## Findings raised here

STK-02 (Medium), STK-05 (Low).
