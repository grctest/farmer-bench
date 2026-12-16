# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specialty defined | `WORKER_SPECIALTIES.milker` label 'Milking and parlor care', minSkill 0.5 (`src/farmbench/engine/workforce.ts:39-46`) | source-verified |
| Not a role string | specialties are keys of `WORKER_SPECIALTIES`; hire roles are a separate list (`src/farmbench/tools/registry/labor.ts:343-347`) | source-verified |
| Parlour mapping exists | `SPECIALTY_FOR_OPERATION.milking = 'milker'` (`src/farmbench/engine/scheduler/index.ts:248-268`) | source-verified |

## Trace

- Tool: `manage_workforce` action `specialty`
- Registry: `workforceToolEntries`
- Handler: `setWorkerSpecialty`
- Mutation: worker seam specialty
- Persisted: `WorkerSeamState`
- Observation: worker status
- Symbols: `WORKER_SPECIALTIES`, `SPECIALTY_FOR_OPERATION`
- Class: source-verified

## Assessment

Pass: the specialty is real and mapped to parlour work; it is not a hireable role.
