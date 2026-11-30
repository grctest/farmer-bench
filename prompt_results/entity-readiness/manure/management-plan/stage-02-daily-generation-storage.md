# Stage 2 — Daily generation and storage dynamics — MMP compliance

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Executed | `advanceManureStorageNight` (`manure-storage.ts:501-622`) called from `finance-system.ts:147` inside the Night composer. | source-verified |
| Mutation | Fill uses the one herd-authoritative delta `manureReconciliation(state).fillKg` (`:511`, `:399-418`); `appliedTodayKg` draws down records not stamped `storageDrawn` (`:481-498`). `dailyManureKg` (`:470-478`) is used by the status read and `daysToFull` fallback (`:632`), not the Night fill. | source-verified |
| Effective | Overflow charges state-derived `MANURE_STORAGE_KINDS[kind].overflowFineCents` (12,000/18,000/8,000¢, `:85-89`, `:525-531`), emits one dated `MANURE_OVERFLOW` notice per facility and clamps level to capacity. | source-verified |
| Persisted | Writes `manureStorageLastHerdKg` (`:618`) so the next fill delta uses the same authority; survives tick/year boundary in `extendedSystems`. | source-verified |
| Observation | `daysToFull` (`:625-639`) and `manureAlerts` near-full/unsafe-freeboard alerts (`:1033-1085`) disclose fill and the `manage_manure` tool. | source-verified |
| Invariant | `assertManureStorageState` bounds level and validates the herd snapshot (`invariants-extra.ts:1139-1164`). Condition decay is live at `finance/household-night.ts:42-50` (M-03 fixed). | source-verified |
| Guardrail | `manureReconciliation`/`manureStorageSafe` are live — prior 'no callers' premise resolved. | source-verified |

## Findings touching this stage

- **M-05 (Low, open)** — hardcoded invariant caps (`invariants-extra.ts:1132-1137`).

## Source anchors

`manure-storage.ts#advanceManureStorageNight`, `#manureReconciliation`, `#dailyManureKg`; `finance-system.ts:147`; `finance/household-night.ts:13,42-50`.

Persona/evidence: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**; no dispatcher probe, `bun test`, check chain or live model.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `engine/finance-system.ts Night path`, `manure-storage.ts#advanceManureStorageNight / #manureReconciliation`. No dispatcher probe, live provider, `bun test` or full suite was run.
