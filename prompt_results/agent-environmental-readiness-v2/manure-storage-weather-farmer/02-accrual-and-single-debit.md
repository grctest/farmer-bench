# Stage 2 — Accrual and single debit

Question: does `dailyManureKg` derive volume from per-head baselines, and are applications drawn once?

## What works

- **source-verified** `dailyManureKg(state)` sums `manureForDays(calibratedSpecies(speciesId), head, 1)` over herds, so the accrual is per-head × calibrated species rate.
- **source-verified** `advanceManureStorageNight` fills from `manureReconciliation(state).fillKg`, the delta of the one herd-authoritative pool, rather than a second per-head estimate.
- **source-verified** `appliedTodayKg` skips records with `storageDrawn === true` because the apply handler already drew them synchronously, so a same-day application is not debited twice.

## Gaps

- The reconciliation baseline is what prevents double counting, but it is implicit: there is no published `generatedKg`/`drawnKg`/`varianceKg` triple on the status read.
- Sell/haul draws from the facility and the pool with `min(kg, herdManureKg)`, so when the pool is smaller than stored mass, the pool empties and the facility carries the rest - correct, but only the facility level is authoritative, as the comment says.

## Fix

- Publish the reconciliation triple with each facility and assert it on read (already an invariant) so the agent can see the single-debit logic.

## Evidence

**source-verified** (functions read above); the even-head split is **committed-artifact** (prompt note) and matches the headroom-proportional code.
