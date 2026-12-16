# Stage 1 - Exposed

**Gate:** one registry entry, correct domain, provider-visible, complete schema, no shadow registration.

| Check | Evidence | Class |
|---|---|---|
| `livestock` valid hire role | `src/farmbench/tools/registry/labor.ts:343-347` | source-verified |
| Distinct band | `livestock` 1600-2800 in `src/farmbench/catalog/data/labour/labour.json` | source-verified |
| Specialties are not roles | `WORKER_SPECIALTIES` keys milker/stockperson (`src/farmbench/engine/workforce.ts:39-46`); role strings are separate | source-verified |
| Specialty assignment tool | `manage_workforce` action `specialty` → `setWorkerSpecialty` (`lat.md/machinery-labor.md`) | source-verified (documented) |

Trace: tool `hire_worker`/`manage_workforce` · registry labor/workforce · schema role/specialty · availability labor domain · mutation `WorkerState.role`, specialty seam · Night labour pass · observation worker status · ledger hire cost · symbols `hire_worker`, `WORKER_SPECIALTIES` · source-verified.

Assessment: Pass.
