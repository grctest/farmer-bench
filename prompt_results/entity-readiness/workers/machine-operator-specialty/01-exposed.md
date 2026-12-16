# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specialty defined at 0.6 | `WORKER_SPECIALTIES.machine_operator` label 'Field and harvest machinery', minSkill 0.6 (`src/farmbench/engine/workforce.ts:39-46`) | source-verified |
| Many operations mapped | `SPECIALTY_FOR_OPERATION` maps till/plant/fertilize/harvest/haul/transport/roll/mulch/stone_pick (`src/farmbench/engine/scheduler/index.ts:248-268`) | source-verified |
| No alias to another specialty | one map lookup per operation (`scheduler/index.ts:327`) | source-verified |

## Trace

- Tool: `manage_workforce` specialty
- Handler: `setWorkerSpecialty`
- Persisted: worker seam
- Symbols: `WORKER_SPECIALTIES`, `SPECIALTY_FOR_OPERATION`
- Class: source-verified

## Assessment

Pass.
