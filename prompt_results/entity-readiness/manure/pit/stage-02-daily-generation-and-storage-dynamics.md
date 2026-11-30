# Stage 02 — Daily generation and storage dynamics

**Stage verdict:** Functional; dual-estimator claim resolved (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `advanceManureStorageNight` live via Night | `finance-system.ts:53,147` | source-verified |
| Fill from `herdManureKg` delta, capacity cap, overflow fine once | `manure-storage.ts:510-557,614-620` | source-verified |
| Synchronized applications drawn once | `appliedTodayKg:481-498` (skips `storageDrawn`) | source-verified |
| Balance persists across tick/year | `extendedSystems.manureStorage` + `manureStorageLastHerdKg` | source-verified |
| `dailyManureKg` is a labelled display projection | `tools/registry/manure-storage.ts:76-84` | Now-fixed — source-verified |

**Trace:** Night `finance-system.ts` → `advanceManureStorageNight` → mass ledger + notice + cash fine → next tick reads persisted balance. No second per-head estimate drives settlement.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `engine/finance-system.ts Night path`, `manure-storage.ts#advanceManureStorageNight / #manureReconciliation`. No dispatcher probe, live provider, `bun test` or full suite was run.
