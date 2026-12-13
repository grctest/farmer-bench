# Stage 2 - Daily generation and storage dynamics

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does the live Night advance fill the stockpile by animal unit, apply capacity and the 8,000c overflow fine, and persist across tick and year?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Generation | `dailyManureKg` from calibrated per-head baselines (`src/farmbench/engine/manure-storage.ts:527-535`; `calibrated-livestock.ts:34-91`). |
| Night caller | `advanceManureStorageNight` from `src/farmbench/engine/finance-system.ts:198`. |
| Fill | Herd-pool delta (`manure-storage.ts:446-465`, `:567`); headroom-proportional split (`:579-588`). |
| Capacity / overflow | Excess clamped; each full facility fined `MANURE_STORAGE_KINDS.stockpile.overflowFineCents = 8_000` once per episode plus `MANURE_OVERFLOW` (`:577-616`); mark clears below 90% (`:617-622`). |
| Persisted state | `levelKg`, `massLedger`, `manureStorageLastHerdKg`, `manureOverflowMarks` (`:164-178`, `:677-698`). |
| Invariants | Mass conservation (`state/manure-invariants.ts:322-350`). |
| Year boundary | No reset; history and marks carry; haul cap scales with year (`:346-347`). |
| Observation | Status fill/freeboard/daysToFull; storage rows; alerts. |
| Exact symbols | `advanceManureStorageNight`, `dailyManureKg`, `manureReconciliation`. |

## Trace

1. Night fill = herd-pool mass gained since the previous Night.
2. Headroom splits the accepted mass; excess is clamped and fined once.
3. `filled - outflows - clampLoss == stored` is invariant-checked.
4. Everything persists into the next season.

## What holds

- One generation authority; capacity enforced; mass conserved; durable.

## Gaps

- Fine per episode, not per Night (MNP-STK-02).
- Clamped mass has no liability beyond the fine (MNP-STK-04).

## Finding links

MNP-STK-02 (Medium), MNP-STK-04 (Low).
