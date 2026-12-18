# Stage 2 — Accrual and single debit

Question: does `dailyManureKg` derive volume from per-head baselines, and are applications drawn once, never double-debited?

Re-audit after remediation. Static audit only: no test or season was run.

## What works

- **source-verified** the herd pool is the one accrual authority: `updateLivestock` adds `head × manureKgPerHead` per tick (`src/farmbench/engine/livestock.ts:318`), and the Night tick supplies `manureKgPerHead: animal.daily_manure_kg_per_head / 4` from the animal catalog (`src/farmbench/engine/livestock-tick.ts:1650`).
- **source-verified** `dailyManureKg` sums `manureForDays(calibratedSpecies(speciesId), head, 1)` over herds (`src/farmbench/engine/manure-storage.ts:528-536`), and the status read publishes it separately from the Night fill so the two estimators cannot be confused.
- **source-verified** the Night fill uses the delta of that same pool, `manureReconciliation(state).fillKg = max(0, herdKg − lastHerdKg)` (`src/farmbench/engine/manure-storage.ts:447-466, 568`), not a second per-head estimate.
- **source-verified** `apply_manure` draws the herd pool and the storage level synchronously (`src/farmbench/tools/registry/manure.ts:711-719`), stamps `storageDrawn: true` on the record (`:678`), and `appliedTodayKg` skips flagged records (`src/farmbench/engine/manure-storage.ts:539-556`). `removeManureFromPool` also lowers `manureStorageLastHerdKg` by the removed kilograms (`:404-440`), so the Night delta is unchanged by a same-day application.
- **source-reasoned (static)** the mass ledger reconciles: `filled − applied − hauled − windrowFeed − clampLoss = facility level` within 1 kg, enforced by `assertManureStorageMassConservation` (`src/farmbench/engine/state/manure-invariants.ts:322-375`) and called from the invariant hub (`src/farmbench/engine/state/invariants.ts:200-201`).

## Gaps

- **source-verified** `dailyManureKg`'s species map disagrees with the live rate for feedlot cattle: `calibratedSpecies('feedlot')` falls through to `beef_cow_calf` = 25 kg/head/day (`src/farmbench/engine/manure-storage.ts:307-315`), while the catalog (`src/farmbench/catalog/data/animals/animals.json:70`) and the grazing table (`src/farmbench/engine/grazing.ts:150-158`) say 20. Any unknown species (e.g. the zero-manure `bees`) also maps to 25. The status estimate therefore drifts from the pool the Night actually fills.
- **source-verified** the Night application drawdown is unreachable for current records: the only writer of `manureApplicationRecords` is `apply_manure`, and it always stamps `storageDrawn: true` (`src/farmbench/tools/registry/manure.ts:653-680`), so `appliedTodayKg` always returns 0. The branch only serves legacy persisted records.
- **source-verified** the pool is rounded to whole kilograms at every reconciliation (`herdManureKg`, `manure-storage.ts:394-401`; `fillKg` at `:453-465`), so sub-kilogram generation is carried only through the raw herd field, not through `lastHerdKg`. A small herd can round to zero fill on a given Night.
- **source-verified** `apply_manure` records the gross nutrient figures with `efficacyFactor` separately (`manure.ts:648-680`) and the soil receives the scaled values, which is documented; the record itself is the only place the efficacy is visible, and `get_manure_applications` must be trusted to show it.

## Fix

- `calibratedSpecies` (`src/farmbench/engine/manure-storage.ts:307`): read the animal catalog's `daily_manure_kg_per_head` (or reuse `DAILY_MANURE_KG_PER_HEAD`) instead of a partial switch; return 0 for species with no manure (bees).
- `appliedTodayKg`: either delete it as dead code or keep it as an explicit legacy path with a comment and a unit fixture; do not describe it as the live single-debit guard.
- Keep `lastHerdKg` fractional (drop the round in the reconciliation) or carry the remainder forward, so small herds cannot lose fill to rounding.

## Evidence

**source-verified** for every function cited above. No runtime probe was run.
