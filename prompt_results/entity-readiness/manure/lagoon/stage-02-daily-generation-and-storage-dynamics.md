# Stage 2 - Daily generation and storage dynamics

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the daily generation authority and the live Night advance fill the lagoon by animal unit, apply capacity and the 18,000c overflow fine, and persist across a tick and year boundary?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Generation | `dailyManureKg` sums calibrated per-head daily manure (`src/farmbench/engine/manure-storage.ts:527-535`; baselines `src/farmbench/engine/calibrated-livestock.ts:34-91`). |
| Night caller | `advanceManureStorageNight` from `src/farmbench/engine/finance-system.ts:198`. |
| Fill | Herd-pool delta `manureReconciliation(...).fillKg` (`manure-storage.ts:446-465`, `:567`); headroom-proportional split (`:579-588`). |
| Capacity / overflow | Accepted = min(generation, headroom); excess is `clampLossKg`; each full facility is fined `MANURE_STORAGE_KINDS.lagoon.overflowFineCents = 18_000` once per episode with a `MANURE_OVERFLOW` notice (`:577-616`); mark clears below 90% (`:617-622`). |
| Persisted state | `levelKg`, `massLedger`, `manureStorageLastHerdKg`, `manureOverflowMarks` (`:164-178`, `:677-698`). |
| Invariants | Mass conservation (`src/farmbench/engine/state/manure-invariants.ts:322-350`). |
| Year boundary | No reset at day 365; levels, marks and history carry; haul cap scales with year (`:346-347`). |
| Observation | Status fill/freeboard/daysToFull; observation storage rows; near-capacity and freeboard alerts. |
| Exact symbols | `advanceManureStorageNight`, `dailyManureKg`, `manureReconciliation`, `MANURE_PROVISIONAL_FREEBOARD_PCT`. |

## Trace

1. Each Night the fill is the new herd-pool mass since the previous Night.
2. Capacity splits the accepted mass; excess is clamped and fined once.
3. The mass ledger proves `filled - outflows - clampLoss == stored`.
4. All fields persist into the next season.

## What holds

- One generation authority; capacity enforced; mass conserved; durable across years.

## Gaps

- The fine is per episode, not per Night (MNP-LAG-02).
- Clamped mass has no liability beyond the fine (MNP-LAG-04).

## Finding links

MNP-LAG-02 (Medium), MNP-LAG-04 (Low).
