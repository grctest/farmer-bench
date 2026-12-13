# Stage 2 - Daily generation and storage dynamics

`dailyManureKg` and `advanceManureStorageNight` must add manure by animal unit, apply the compliance capacity and overflow fine, and persist the balance across a tick and year boundary.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| One generation authority | Pass | source-verified | `src/farmbench/engine/manure-storage.ts#dailyManureKg:527-535` from calibrated species baselines; `#manureReconciliation:446-...` is the herd pool the Night pass uses (`:567`) |
| Night caller is live | Pass | source-verified | `src/farmbench/engine/finance-system.ts:53`, `:198` calls `advanceManureStorageNight` |
| Capacity is enforced | Pass | source-verified | Accepted kg is bounded by total headroom (`manure-storage.ts:571-588`) |
| Overflow is priced once per mark | Pass | source-verified | `MANURE_STORAGE_KINDS[kind].overflowFineCents` paid once while `marks` holds the facility (`:589-616`) |
| Mass balance persists | Pass | source-verified | `withMassDelta` records filled/clamp-loss (`:677-690`); `removeManureFromPool` reconciles the herd pool (`:691-698`); baseline stamped at `:696` |
| Same-day application is not double-debited | Pass | source-verified | `appliedTodayKg` excludes records already drawn from storage (`:538-555`) |
| Year boundary is safe | Pass | source-verified | Levels and marks are plain persisted state; the clock is only used for notice ids and compost age ordinals (`:645-648`) |
| Compost cure advances on Night | Pass | source-verified | `:625-676` with `COMPOST_TURNS_REQUIRED`/`COMPOST_CURE_DAYS` |

## Full trace

- **Public tool/action:** `manage_manure` storage actions; `apply_manure`.
- **Handler:** `src/farmbench/tools/registry/manure-storage.ts`; `src/farmbench/tools/registry/manure.ts#applyManure`.
- **Mutation:** facility `levelKg`, windrows, mass ledger, herd pool, overflow marks (`manure-storage.ts:558-699`).
- **Night caller:** `finance-system.ts:198`.
- **Observation:** `manureAlerts` capacity/freeboard/reconciliation rows (`:1150-1223`).
- **Ledger effect:** overflow fine `fines`/`cash` (`:592-598`); compost cure labour (`:656-666`).
- **Source symbols:** `dailyManureKg`, `manureReconciliation`, `advanceManureStorageNight`, `drawManureFromStorage`, `removeManureFromPool`.
- **Evidence class:** source-verified.

## Analysis

The Night pass is a genuine mass-conserving loop: fill from the herd-authoritative pool, draw down same-day applications, cap at headroom, fine overflow once, cure compost, and stamp the reconciliation baseline. Nothing here is caller-controlled, and the state is plain persisted data that a year boundary cannot invalidate.

## Stage findings

None.
