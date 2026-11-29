# Stage 06 — Live path versus advisory

**Stage verdict:** Fully live; dated "dead helper" claim resolved (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `advanceManureStorageNight` live in `finance-system.ts` | `:53,147` | source-verified |
| `manureStorageSafe` live | `manure-storage.ts:1061`; `tools/registry/manure.ts:595` | Now-fixed — source-verified |
| `manureReconciliation` live | `manure-storage.ts:511,630,1076` | Now-fixed — source-verified |
| `dailyManureKg` display-only, explicitly labelled | `tools/registry/manure-storage.ts:76-84` | Now-fixed — source-verified |

**Trace:** Night → storage engine → status read. No helper is merely re-exported; every named helper has a production caller or is explicitly labelled as a projection.

**Findings:** none.
