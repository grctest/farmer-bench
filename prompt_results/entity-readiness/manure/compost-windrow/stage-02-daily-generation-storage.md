# Stage 02 — Daily generation and storage

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `advanceManureStorageNight` live via Night | `finance-system.ts:53,147` | source-verified |
| Herd-authoritative fill; compost cures on `manure.compost` seed | `manure-storage.ts:510-511,558-598` | source-verified |
| Cure stamps labour hours and date | `:588-597` | source-verified |
| Balance/state persists across tick/year | `extendedSystems.manureStorage` | source-verified |
| `dailyManureKg` labelled display estimator | `tools/manure-storage.ts:76-84` | Now-fixed — source-verified |

**Trace:** Night → fill + windrow temperature/cure → mass ledger + notices → persisted state. A second Night pass does not double-cure a `cured` windrow (`:559`).

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `engine/finance-system.ts Night path`, `manure-storage.ts#advanceManureStorageNight / #manureReconciliation`. No dispatcher probe, live provider, `bun test` or full suite was run.
