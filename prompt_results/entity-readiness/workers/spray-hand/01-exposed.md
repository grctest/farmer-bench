# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specialty defined at 0.6 | `WORKER_SPECIALTIES.spray_hand` label 'Crop-protection application', minSkill 0.6 (`src/farmbench/engine/workforce.ts:39-46`) | source-verified |
| Mapped to spray | `SPECIALTY_FOR_OPERATION.spray = 'spray_hand'` (`src/farmbench/engine/scheduler/index.ts:248-268`) | source-verified |
| Assignment tool exists | `manage_workforce` action `specialty` -> `setWorkerSpecialty` (`workforce.ts:1002`) | source-verified |

## Trace

- Tool: `manage_workforce`
- Registry: `workforceToolEntries`
- Handler: `setWorkerSpecialty`
- Persisted: worker seam
- Symbols: `WORKER_SPECIALTIES`, `SPECIALTY_FOR_OPERATION`
- Class: source-verified

## Assessment

Pass.
