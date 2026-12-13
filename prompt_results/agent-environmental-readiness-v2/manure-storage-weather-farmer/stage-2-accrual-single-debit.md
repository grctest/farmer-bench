# Stage 2 - Accrual and single debit

Does `dailyManureKg` derive volume from per-head baselines, and are applications drawn once,
never double-debited?

## Public surface

- `src/farmbench/engine/manure-storage.ts#dailyManureKg`, `#herdManureKg`,
  `#manureReconciliation`, `#removeManureFromPool`, `#drawManureFromStorage`,
  `#advanceManureStorageNight`.
- `apply_manure` (`src/farmbench/tools/registry/manure.ts`) - the live application path.
- Herd accrual: `src/farmbench/engine/livestock.ts` (`manureKg` accumulates per head-day)
  from `src/farmbench/engine/calibrated-livestock.ts` baselines.

## What the design docs promise

`lat.md/environmental-systems.md#Manure storage and valorization`: generation uses the
existing calibrated per-head baselines and application drawdown reads the existing compliance
records, so no second nutrient ledger is created; fill only from the one herd-authoritative
pool. `lat.md/environmental-systems.md#Manure application`: the apply tool is the single
record writer.

## Source trace

- `dailyManureKg` sums `manureForDays(calibratedSpecies(speciesId), head, 1)` over herds (a
  display estimator).
- The Night fill is `manureReconciliation(state).fillKg = max(0, herdManureKg -
  manureStorageLastHerdKg)`, i.e. the herd-pool delta, then `lastHerdKg` is reset to the
  post-overflow pool.
- `apply_manure` writes one `MANURE-######` record with `storageDrawn: true`, removes the
  kilograms from the herd pool (adjusting `manureStorageLastHerdKg` by the same amount when
  facilities exist), then draws the same kilograms from storage (`drawManureFromStorage`).
- `advanceManureStorageNight` draws `appliedTodayKg` - records of the day **without** the
  `storageDrawn` flag - so current apply records are skipped and only legacy unflagged
  records are debited at Night.

## What works

- Volume derives from calibrated per-head baselines (with the guardian-dog and poultry
  profiles), and the Night fill uses the herd-pool delta rather than re-estimating, so the
  field and storage paths cannot diverge.
- The current apply path is drawn exactly once: the synchronous pool+storage draw is stamped and the Night skips it.
- Hauls and compost piles also draw the stored level and keep the herd-pool high-water mark
  consistent, so a later Night fill does not re-credit the removed mass.

## What is broken or missing for an AI agent

1. **Stored manure cannot be applied after the herd pool is empty (Medium).**
   `apply_manure` refuses with `INSUFFICIENT_INVENTORY` when `removeManureFromPool` cannot
   cover `manureKg`, before it ever consults the stored facility level - although
   `haulManure` explicitly documents that "after the producing herd is sold the herd pool can
   be empty while the store still holds manure". The same stored mass is haulable but not
   applicable.
2. **The herd pool is unbounded and floods a late facility (Medium).**
   `livestock.ts` accumulates `manureKg` with no cap, and `manureStorageLastHerdKg` starts
   undefined, so the first Night after registering a facility credits the entire accumulated
   pool. If it exceeds headroom the excess is discarded as clamp loss and the facility is
   fined, even though the agent did nothing wrong that day.
3. **The Night drawdown is effectively dead code (Low).** Every current record is stamped
   `storageDrawn`, so `appliedTodayKg` is empty for new runs; only imported old records use it.
   That is harmless but the stage-2 "Night reconciles applications" path no longer settles
   anything.

## How to fix

- In `apply_manure`, draw from the herd pool and storage together (e.g. allow the storage draw
  to cover the shortfall) instead of refusing when the pool alone is short.
- Cap or periodically settle the herd pool (e.g. a default stockpile) so registering a
  facility cannot flood it; or initialize `manureStorageLastHerdKg` to the current pool at
  registration.
- Keep the unflagged-record path for migrations, but assert in status when it is non-empty.
