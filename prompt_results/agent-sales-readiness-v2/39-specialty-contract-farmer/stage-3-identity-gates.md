# Stage 3 — Identity gates

**Works (source-verified).** `specialtyIdentityGates(programmeId, record)` (`src/farmbench/engine/specialty-contracts.ts:1128-1180`) fails closed: unknown programme throws; each gate whose document is listed in the programme is checked, and gates with a document but no evidence fail. It ANDs variety/approved SKU (`:1140-1145`), isolation distance (`:1146-1155`), cleanout evidence (`:1156-1160`), off-type tolerance (`:1161-1163`) and refuge/audit terms. Live callers:

- `markets-specialty.ts:702-703` (sample/record path returns `gates` and `failed`).
- `markets-specialty.ts:1181` (settlement path re-evaluates gates from persisted state).
- `market-system.ts:1167` (Night/system consistency).

A non-conforming lot is therefore blocked before premium cash posts, and the block names `get_specialty_terms` when the programme is unknown (`markets-specialty.ts:693-700`).

**Broken / missing (finding F-01).** The doc names `cleanoutComplete` as the gate (`lat.md/marketing-channels.md:15`; helper at `specialty-contracts.ts:247-252`), but the live gate calls `cleanoutEvidenceStatus` directly at `:1156-1160`. `cleanoutComplete` has no live caller (only its definition and public re-exports in `public/engine.ts`, `public/engine-finance.ts`), so an auditor following the doc reads dead code. The *behaviour* is correct (0/0 evidence is `no_evidence`, not `met`), but the documented symbol is misleading.

**Fix.** Route the cleanout branch through `cleanoutComplete(...)` or delete the helper and correct the `lat.md` link to `cleanoutEvidenceStatus`.

Grounding: `lat.md/compliance-trade.md#Specialty contracts and identity preservation`, `lat.md/marketing-channels.md#Specialty contracts`.
