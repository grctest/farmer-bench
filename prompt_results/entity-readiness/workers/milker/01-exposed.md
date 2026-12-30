# 01 — Exposed

One registry entry, correct phase/domain, provider-visible, exported schema
admits every handler action/argument, no placeholder or shadow registration for
the milker surface.

Evidence class: **source-verified** (no runtime probe).

## Evidence matrix

| Surface | What the source does | Symbol | Evidence |
|---|---|---|---|
| Specialty vocabulary | `milker: { label: 'Milking and parlor care', minSkill: 0.5 }` in the closed map; ids validated by `isWorkerSpecialtyId` | `engine/workforce.ts#WORKER_SPECIALTIES`, `#isWorkerSpecialtyId` | source-verified |
| No role string | `WorkerRole` is `operator|field|livestock|logistics|foreman`; `ROLE_WAGE_BAND` has no `milker`; `hire_worker` rejects `role: 'milker'` (`validRoles`) | `engine/labour-management.ts#WorkerRole`, `#ROLE_WAGE_BAND`; `tools/registry/labor.ts#laborToolEntries` | source-verified |
| Assignment tool | `manage_workforce` (domain `labor`, phase `M/A/E`, no `available`/`prerequisite` gate) exposes `action=specialty` and `action=hire&specialty=…` | `tools/registry/workforce.ts#workforceToolEntries` | source-verified |
| Schema admits args | generated fallback schema for `manage_workforce` contains `action, workerId, worker_id, specialty, certification, cert, task, chore, duty, assignees, intervalDays, herdId, herd_id, limitCents, limit_cents, dutyId` (`additionalProperties: false`); `specialty` is present | `tools/input-schema-fallbacks.json` (`tools.manage_workforce`), `tools/registry.ts#fallbackInputSchema` | source-verified |
| Single registration | `TOOL_REGISTRY` is built from ordered entries and asserts duplicate names on construction; one `manage_workforce` entry | `tools/registry.ts#TOOL_REGISTRY` (`TOOL_BY_NAME` duplicate throw) | source-verified |
| Parlor tool | `manage_livestock` (domain `livestock`, phase `M/A/E`, `available: state => state.livestock.length > 0`, `prerequisite: 'livestock'`) exposes `collect`; `product`, `unit`, `animalIds`, `tankTempC`, `force`, `timesPerDay` are admitted | `tools/livestock/livestock.ts#livestockToolEntries`; `tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` | source-verified |
| Procedure map | `SPECIALTY_FOR_OPERATION.milking = 'milker'` | `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | source-verified |
| Chore spec | `TASK_KIND_SPECS.milking = { label: 'Parlor milking round', baseHours: 1.5, minSkill: 0.5 }`; `SPECIALTY_TASK_REQUIREMENTS.milking = 'milker'` | `engine/task-assignments.ts#TASK_KIND_SPECS`, `#SPECIALTY_TASK_REQUIREMENTS` | source-verified |
| Care task | `CARE_TASK_SPECS.milking = { label: 'Milk herd', hours: 1, costCents: 0, wageAccount: 'wages' }` | `engine/care.ts#CARE_TASK_SPECS` | source-verified |

## Notes / gaps

- The chore and care-task entries below are *exposed* but see
  [stage-05](stage-05-task-assignment-review-delegation.md) and
  [MILK-03](findings-and-fixes.md): `planChore` rejects `kind === 'milking'`
  before the specialty check, and the care-task duty is not specialty-gated
  ([MILK-04](findings-and-fixes.md)).
- The specialty is exposed through one tool family (`manage_workforce`) and one
  consumption family (`manage_livestock collect`); no placeholder or shadow
  registration was found.

## Stage verdict

**Fully exposed** (source-verified).
