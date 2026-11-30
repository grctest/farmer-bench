# Stage 2 — Daily generation and storage dynamics — Waste duty

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Executed | `advanceManureStorageNight` (`manure-storage.ts:501-622`) called from `finance-system.ts:147`. | source-verified |
| Mutation | Fill from `manureReconciliation(state).fillKg` (`:511`, `:399-418`); `appliedTodayKg` skips `storageDrawn` records (`:481-498`). | source-verified |
| Effective | Overflow charges `MANURE_STORAGE_KINDS[kind].overflowFineCents` (12,000/18,000/8,000¢, `:85-89,525-531`), one dated `MANURE_OVERFLOW` notice, level clamped. | source-verified |
| Persisted | `manureStorageLastHerdKg` (`:618`) survives tick/year in `extendedSystems`. | source-verified |
| Observation | `daysToFull` (`:625-639`), `manureAlerts` (`:1033-1085`). | source-verified |
| Invariant | Condition decay live at `finance/household-night.ts:42-50` (M-03 fixed); level bounds at `invariants-extra.ts:1139-1164`. | source-verified |
| Guardrail | `manureReconciliation`/`manureStorageSafe` live — prior 'no callers' premise resolved. | source-verified |

Findings: **M-05** (Low, hardcoded caps). Anchors: `manure-storage.ts#advanceManureStorageNight`, `#manureReconciliation`, `#dailyManureKg`; `finance-system.ts:147`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `engine/finance-system.ts Night path`, `manure-storage.ts#advanceManureStorageNight / #manureReconciliation`. No dispatcher probe, live provider, `bun test` or full suite was run.
