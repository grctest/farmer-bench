# Stage 06 — Live path versus advisory

**Stage verdict:** Fully live (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `advanceManureStorageNight` live in `finance-system.ts` | `:53,147` | source-verified |
| `manureStorageSafe` live | `manure-storage.ts:1061`; `tools/manure.ts:595` | Now-fixed — source-verified |
| `manureReconciliation` live | `manure-storage.ts:511,630,1076` | Now-fixed — source-verified |
| Single generation authority with labelled estimators | `:510-511,614-620`; status `:76-84` | Now-fixed — source-verified |

**Trace:** Night → storage engine → status read. No helper is only re-exported.

**Findings:** none.
