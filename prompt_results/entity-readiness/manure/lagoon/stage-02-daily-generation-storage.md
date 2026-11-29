# Stage 02 — Daily generation and storage

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `advanceManureStorageNight` live via Night | `finance-system.ts:53,147` | source-verified |
| Herd-authoritative fill, cap, overflow fine once | `manure-storage.ts:510-557,614-620` | source-verified |
| Applications drawn once (`storageDrawn` skip) | `appliedTodayKg:481-498` | source-verified |
| Balance persists across tick/year | `extendedSystems.manureStorage` + last-herd stamp | source-verified |
| `dailyManureKg` labelled display estimator | `tools/manure-storage.ts:76-84` | Now-fixed — source-verified |

**Trace:** Night → fill/fine/drawdown → mass ledger + notice → persisted state. No second estimator drives settlement.

**Findings:** none.
