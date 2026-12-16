# Stage 2 - Contracting

Verdict: **Fully functional** for signing/filing; one exported deadline helper is dead (F25-01).

Goal: `sign_specialty_contract` creates the programme contract and delivery schedule; `file_specialty_document` files only published document ids; the separate forward family stays separate; duplicates, slot/day validation, missing-document recovery and contract visibility work.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Sign tool | `sign_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:372`), `M/A/E` | source-verified |
| File tool | `file_specialty_document` (`:560`), `M/A/E`, published ids only | source-verified |
| Forward family | `sign_marketing_contract` (`src/farmbench/engine/marketing-contracts.ts#signForwardContract`) is a separate tool and does not satisfy specialty identity gates | source-verified |
| Identity gates | `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:1190`) | source-verified |
| Document evidence | `cleanoutEvidenceStatus` (`:265`), `cleanoutComplete` (`:280`) - an unevidenced 0/0 log is `no_evidence` | source-verified |
| Audit | `stewardshipAudit` (`:396`) with saved-trait fine | source-verified |
| Deadlines | `namedDeadlines` surfaces `specialty:delivery:<id>` with `settle_specialty_contract` (F25-01 deadline gap resolved); the exported `specialtyContractDeadlines` (`markets-specialty.ts:102`) still has no caller | source-verified |

## Gate Results

- Exposed/reachable/executed: pass - both tools registered once with closed document ids.
- Effective: pass - identity gates are state-derived.
- Observable: pass on named deadlines; one redundant helper remains uncalled.
- Settled/durable: pass - contract persisted and validated.
- Repeatable: pass - duplicate signing refused.

Finding: F25-01 (Medium, narrowed to the dead helper).
