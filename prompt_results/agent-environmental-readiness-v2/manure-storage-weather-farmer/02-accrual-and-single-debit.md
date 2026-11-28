# Stage 2 — Accrual and single debit

`dailyManureKg` derives volume from calibrated per-head baselines, and applications are drawn once through a `storageDrawn` guard. **Works.** [source-verified]

- `dailyManureKg(state)` sums `manureForDays(calibratedSpecies(herd.speciesId), herd.head, 1)` over `state.livestock` — `src/farmbench/engine/manure-storage.ts:419-427`.
- `appliedTodayKg` filters today's compliance `manureApplicationRecords` and excludes records stamped `storageDrawn === true` with the explicit comment that re-debiting would charge mass twice — `manure-storage.ts:429-447`. The synchronous apply handler stamps that marker; the Night sweep reads the same pool (`manure-storage.ts:459-466`).
- Night fill is credited from `manureReconciliation(state).fillKg` (herd-pool delta), not a second per-head estimate, so field application and storage cannot diverge (`manure-storage.ts:457-462`).
- Design intent: `lat.md/environmental-systems.md#Manure storage and valorization` and `#Manure management`. [committed-artifact]

Gap (F1): with multiple facilities the pooled `fillKg` is divided by facility count (`manure-storage.ts:461-462`) rather than allocated by herd/capacity, so per-facility fill can be wrong even though the farm total is conserved.
