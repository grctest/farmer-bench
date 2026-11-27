# Stage 2 — Accrual and single debit

**Question:** does `dailyManureKg` derive volume from per-head baselines, and are applications drawn once, never double-debited?

**Source-verified.** `src/farmbench/engine/manure-storage.ts#dailyManureKg` (lines 413-421) sums `manureForDays(calibratedSpecies(herd.speciesId), herd.head, 1)` over the live herd — a real per-head baseline from the calibrated manure tables, rounded to whole kg.

**But the Night system does not use that figure as its authority.** `advanceManureStorageNight` (lines 451-456) takes `generation = manureReconciliation(state).fillKg / facilities.length`, where `manureReconciliation` (line ~350) derives `fillKg` from the difference between current `herdManureKg` and the persisted `manureStorageLastHerdKg`, clamped at zero. `dailyManureKg` is only a fallback in `daysToFull` (line 554) and the labelled status row. This prevents field application and storage from double-counting the same herd pool, but the two numbers can differ whenever herd output was already consumed by field spreading or a prior night.

**Single-debit guard:** `appliedTodayKg` (lines 424-441) sums only compliance records dated to the current year/day **and** whose `storageDrawn !== true`. The apply handler marks synchronously drawn records with that flag, so the Night pass cannot debit the same mass a second time. `withStorage` writes `facilities`, `windrows` and `hauls` together, so level and drawdown commit atomically.

**Verdict:** the anti-double-debit contract is genuinely live, but the headline `dailyManureKg` is a secondary estimator, not the settlement input. **Fix:** either drive `generation` from `dailyManureKg` with an explicit "already-applied" subtraction, or rename `dailyGenerationKg` in status to `calibratedEstimateKg` and make `nightFillKg` the primary displayed fill rate (the labels already exist in `registry/manure-storage.ts:79-81`).
