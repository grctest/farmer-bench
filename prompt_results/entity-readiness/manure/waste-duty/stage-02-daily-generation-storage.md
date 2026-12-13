# Stage 2 - Daily generation and storage dynamics

`dailyManureKg` and `advanceManureStorageNight` must add manure by animal unit, apply the duty capacity and overflow fine, and persist the balance across a tick and year boundary.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| One generation authority | Pass | source-verified | `src/farmbench/engine/manure-storage.ts#dailyManureKg:527-535`; herd pool via `#manureReconciliation:446-...` |
| Night caller is live | Pass | source-verified | `src/farmbench/engine/finance-system.ts:53`, `:198` |
| Capacity enforced | Pass | source-verified | Headroom cap (`manure-storage.ts:571-588`) |
| Overflow fine | Pass | source-verified | `MANURE_STORAGE_KINDS[kind].overflowFineCents` once per facility mark (`:589-616`) |
| Mass persists across tick/year | Pass | source-verified | `withMassDelta` (`:677-690`), pool reconciliation (`:691-698`), baseline stamp (`:696`) |
| Same-day application not double-debited | Pass | source-verified | `appliedTodayKg` excludes `storageDrawn` records (`:538-555`) |

## Full trace

- **Public tool/action:** `manage_manure` storage actions; `apply_manure`.
- **Handler:** `src/farmbench/tools/registry/manure-storage.ts`; `src/farmbench/tools/registry/manure.ts#applyManure`.
- **Mutation:** facility level, windrows, herd pool, overflow marks (`manure-storage.ts:558-699`).
- **Night caller:** `finance-system.ts:198`.
- **Observation:** `manureAlerts` capacity/freeboard rows (`:1150-1223`).
- **Ledger effect:** overflow fine (`:592-598`).
- **Source symbols:** `dailyManureKg`, `advanceManureStorageNight`, `manureReconciliation`.
- **Evidence class:** source-verified.

## Analysis

The storage loop is shared with the MMP entity and is mass-conserving: generation from the herd-authoritative pool, headroom cap, one overflow fine per mark and a persisted baseline. No caller can inject mass or capacity.

## Stage findings

None.
