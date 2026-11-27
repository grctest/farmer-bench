# Stage 1: Orientation

Do observation and compliance reads expose programme terms, required documents and gate state?

## Design intent

lat.md/compliance-trade#Specialty contracts and identity preservation: documents and gates must be readable before an IP sale.

## Source-verified evidence

- `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:793`) and observability read (`src/farmbench/tools/registry/observability.ts:105,1612`) surface `SPECIALTY_PROGRAMME_TERMS`, including `documents`, `approvedSkuIds`, `premiumCentsPerBu`.
- Observation opportunities (`src/farmbench/engine/observe-views.ts:932-947`) expose `programmeId`, `premiumCentsPerBu` and `enablingTool: settle_specialty_contract`.
- Lots whose programme is persisted under `lot.specialtyIdentity.programmeId` (written by `withLotIdentity`, `markets-specialty.ts:184-199`) are **not** matched by the slice's top-level `lot.programmeId` check (`observe-views.ts:933-935`).

## Verdict

PARTIAL — terms are observable, but IP lots stamped by settlement drop out of the opportunity slice.

## Finding (MEDIUM)

Observation filters only top-level `lot.programmeId`, so identity-preserved lots stamped through `withLotIdentity` (the normal settlement path) become invisible to the agent's opportunity read.

**Evidence:** observe-views.ts:932-947; markets-specialty.ts:184-199,1265-1274

**Fix:** Read `(lot.specialtyIdentity?.programmeId ?? lot.programmeId)` in the `identityPreserved` filter and pass that resolved id to `specialtyProgrammePremiumCentsPerBu`.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
