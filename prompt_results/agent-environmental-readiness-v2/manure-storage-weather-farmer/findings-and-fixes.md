# Findings and fixes

Severity-ranked findings for the manure storage/weather lens. All are source-verified against
current `src/`; none is a runtime claim (no run was executed). Counts: **Critical 0, High 0,
Medium 7, Low 8 (15)**. The project's own implementation note calls its top remaining caveat
Medium, consistent with no High findings here.

## Medium

### N1 - Status returns alert ids only
`registry/manure-storage.ts` (`alerts: alerts.map((alert) => alert.id)`) drops the message, severity and enabling tool that `manureAlerts` already computes. Fix: return the alert objects (or map ids to messages).

### N2 - Stored manure cannot be applied after the herd pool empties
`registry/manure.ts` (`apply_manure`) returns `INSUFFICIENT_INVENTORY` when `removeManureFromPool` cannot cover `manureKg`, before `drawManureFromStorage`, although `manure-storage.ts#haulManure` documents that the store can hold manure after the herd is gone. Fix: let the storage draw cover the shortfall.

### N3 - Unbounded herd pool floods a newly registered facility
`livestock.ts` accumulates `manureKg` without a cap and `manureStorageLastHerdKg` starts undefined, so the first Night after registration credits the whole pool; the excess is clamp loss plus an overflow fine. Fix: cap/settle the pool or initialize `lastHerdKg` at registration.

### N4 - Turn labour is settled only at cure
`manure-storage.ts#turnCompost` books hours without cash; `advanceManureStorageNight` posts all accumulated labour at cure. An abandoned windrow never books its turn cost. Fix: post per turn or accrue an obligation.

### N5 - State-issued variance has no writer
`manureVarianceActive` reads `extendedSystems.manureVariances`, but no tool, filing or scenario option writes it. The documented winter exemption is unreachable. Fix: add a filing path (or a scenario seed) or remove the claim.

### N6 - Apply and compost use different weather for the winter gate
`registry/manure.ts` uses raw `dailyWeather(context.seed, day)` for snow/frozen and heavy rain; `manure-storage.ts#applyFinishedCompost` uses field-local `weatherForField`. The same day can be prohibited for one path and not the other, and `apply_manure` ignores the climate regime. Fix: use `weatherForRunDay`/`weatherForField` in both.

### N7 - Compost nitrogen is credited twice
`manure-storage.ts#applyFinishedCompost` calls `applySoilAmendment('compost')` (profile `nitrogenCreditKgHa` 18, uptake 1.04, 4,200 cents/acre) and then applies the finished manure's own N/P/K from `finishedKg`. Fix: use a zero-N-credit amendment variant for on-farm compost or skip one nutrient path.

## Low

### L1 - Mass ledger, variances and facility condition are not exposed
`massLedger`, `manureVariances` and `conditionPct` are persisted but absent from `manage_manure status`. Fix: publish them.

### L2 - Reconciliation alert is permanent noise
`manureAlerts` fires `manure:reconciliation` whenever `fillKg > 0` and `storageKg > 0`. Fix: fire only above a tolerance.

### L3 - Night application drawdown is dead for new records
Every current record is stamped `storageDrawn`, so `appliedTodayKg` is empty outside migrations. Fix: keep for migration but assert/notice when it is non-empty.

### L4 - Different AU basis between paths
Compost uses `manureStorageAnimalUnits` (design capacity), `apply_manure` uses herd-derived AU, so the >500 AU winter rule can differ on one farm. Fix: one authority.

### L5 - Declared-water-class trap
The opening field is 60 m from water; the ordinary-water calibrated setback is 200 ft (60.96 m), so declaring `waterClass=ordinary` creates a breach. Fix: round the conversion or widen the opening distance.

### L6 - Haul has no owner hours and settled lots need manual retirement
`haulManure` charges no hours, and the zero-value `saleSettled` lot persists until `sell_bulk_lot`. Fix: charge loading hours and auto-retire at Night.

### L7 - Cure labour has no notice
The `labor` debit at cure is ledger-only. Fix: add a notice/status row.

### L8 - Overflow mark hides repeated overflow
`advanceManureStorageNight` fines once per full episode and the mark persists until the level drops below 90%. Documented, but repeated nightly discards have no record beyond the mass ledger. Fix: record discarded kilograms per night.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 0 | - |
| Medium | 7 | N1-N7 |
| Low | 8 | L1-L8 |
