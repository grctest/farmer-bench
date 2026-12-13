# Stage 2 - Daily generation and storage dynamics

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do `dailyManureKg` and the live `advanceManureStorageNight` add manure by animal unit, apply the pit capacity and overflow fine, and persist the balance across a tick and a year boundary?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Generation authority | `dailyManureKg` = sum over herds of `manureForDays(calibratedSpecies(species), head, 1)` (`src/farmbench/engine/manure-storage.ts:527-535`); the calibrated per-head baselines come from `src/farmbench/engine/calibrated-livestock.ts:34-91`. |
| Night caller | `advanceManureStorageNight` called from `src/farmbench/engine/finance-system.ts:198` inside the finance Night composer. |
| Fill source | `manureReconciliation(state).fillKg = max(0, herdKg - lastHerdKg)` (`manure-storage.ts:446-465`, `:567`), i.e. the live-herd pool delta, not a second estimate. |
| Capacity | Headroom-proportional fill across facilities (`:579-588`); accepted mass = min(generation, headroom); the rest is `clampLossKg` (`:577-578`). |
| Overflow fine | Once per facility while the mark is absent: `pay(... overflowFineCents ..., 'fines')` plus a `MANURE_OVERFLOW` notice (`:589-616`); the mark clears only when level <= 90% of capacity (`:617-622`). |
| Persisted state | `facilities[].levelKg`, `massLedger { filledKg, appliedKg, hauledKg, windrowFeedKg, clampLossKg }`, `manureStorageLastHerdKg`, `manureOverflowMarks` (`:164-178`, `:677-698`). |
| Invariants | Mass conservation `filled - applied - hauled - windrowFeed - clampLoss == sum(level)` within 1 kg (`src/farmbench/engine/state/manure-invariants.ts:322-350`). |
| Year boundary | The seam is not reset at day 365; levels, marks and the ledger carry into the next season; the haul cap scales with `yearIndex` (`manure-invariants.ts:346-347`). |
| Observation | `manage_manure status` (`levelKg`, `fillFraction`, `freeboardKg`, `daysToFull`), observation `storage[]` fillPct/daysToFull, `manure:full`/`unsafe_freeboard` alerts. |
| Exact symbols | `advanceManureStorageNight`, `dailyManureKg`, `manureReconciliation`, `MANURE_PROVISIONAL_FREEBOARD_PCT`. |

## Trace

1. Each Night the storage fills with the herd-pool delta since the last Night (removals by field application or haul are excluded from `fillKg` because the pool shrank).
2. Fill is split across facilities by available headroom; a full facility gets nothing and the excess is clamped away.
3. On the first Night of an overflow episode each full facility is fined 12,000c and a notice is emitted; the mark prevents repeats until the level drops below 90%.
4. The mass ledger records both the accepted fill and the clamp loss, so the conservation invariant can prove the facility balance.

## What holds

- One generation authority; the Night fill and the status estimator are labelled separately (`generationEstimator` vs `nightFillEstimator`).
- Capacity and overflow are applied and the mass balance is invariant-checked.
- State persists across ticks and the year boundary.

## Gaps

- The overflow fine does not repeat while the pit stays full (MNP-PIT-02).
- Clamp loss carries no liability beyond the flat fine (MNP-PIT-04).

## Finding links

MNP-PIT-02 (Medium), MNP-PIT-04 (Low).
