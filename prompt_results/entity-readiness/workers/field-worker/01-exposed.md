# Stage 1 - Exposed

**Gate:** one registry entry, correct domain, provider-visible, complete schema, no shadow registration.

| Check | Evidence | Class |
|---|---|---|
| `field` is a valid hire role | role list `src/farmbench/tools/registry/labor.ts:343-347` | source-verified |
| Field wage band distinct | `field` 1500-2600 in `src/farmbench/catalog/data/labour/labour.json` (vs machinery/livestock/logistics) | source-verified |
| Band validated at hire | band read and range-checked `labor.ts:434-480` | source-verified |
| No role upgrade on hire | hired `WorkerState.role` is the requested role (`labor.ts:590-660`) | source-verified |

Trace: tool `hire_worker` · registry `laborToolEntries` · schema role/skill/wage/shift · availability labor domain · handler hire · mutation `labour.workers` · Night `createLaborSystem` · persisted `WorkerState` · observation hire market · ledger hire cost · symbols `hire_worker`, `hireWorker` · source-verified.

Assessment: Pass.
