# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specialty defined | `WORKER_SPECIALTIES.stockperson` label 'Stock handling and health', minSkill 0.5 (`src/farmbench/engine/workforce.ts:39-46`) | source-verified |
| Not a role string | hire roles separate (`src/farmbench/tools/registry/labor.ts:343-347`) | source-verified |
| No `SPECIALTY_FOR_OPERATION` entry | the operation map (`src/farmbench/engine/scheduler/index.ts:248-268`) has no stockperson key; observe-views states stockperson binding is governed by `SPECIALTY_TASK_REQUIREMENTS`/`SPECIALTY_FOR_CARE_TASK` (`observe-views.ts:4693`) | source-verified |

## Trace

- Tool: `manage_workforce` action `specialty`
- Registry: `workforceToolEntries`
- Handler: `setWorkerSpecialty`
- Persisted: worker seam
- Symbols: `WORKER_SPECIALTIES`, `SPECIALTY_FOR_CARE_TASK`
- Class: source-verified

## Assessment

Pass on identity; the missing work-order mapping is recorded in STK-A1.
