# Daily mass accrual — pit-overflow and carcass farmer

## Verdict

**Partially guarded (symbol drift).** Storage fills from persisted herd output on Night ticks, but the authority is the herd-pool delta, not `dailyManureKg`.

## Design intent (lat.md)

`lat.md/environmental-systems.md#Manure storage and valorization` (`:45`) attributes generation to `[[src/farmbench/engine/manure-storage.ts#dailyManureKg]]` and drawdown/overflow to `advanceManureStorageNight`; `lat.md/finance-night.md#Night settlement` places storage work on the Night close. The prompt §3.1 names `dailyManureKg` as the fill authority.

## Current-source verification

- **source-verified** `manure-storage.ts:419-427` — `dailyManureKg` sums a per-head `manureForDays(calibratedSpecies(...), head, 1)` estimate; it is an advisory estimator.
- **source-verified** `manure-storage.ts:347-354` — `herdManureKg` sums the persisted `herd.manureKg` pool; `:361-380` `manureReconciliation` returns `fillKg = max(0, herdKg − lastHerdKg)`, clamping negative deltas so field applications cannot mint storage mass.
- **source-verified** `manure-storage.ts:450-462` — `advanceManureStorageNight` sets `generation = manureReconciliation(state).fillKg / facilities.length` and `drawdown = appliedTodayKg(...) / facilities.length`; it never calls `dailyManureKg`. Only `daysToFull:553-567` and the `manage_manure status` readout use the estimator.
- **source-verified** `manure-storage.ts:430-447` — `appliedTodayKg` skips records already stamped `storageDrawn === true`, preventing a second debit.
- **source-verified** `finance-system.ts:147` invokes `advanceManureStorageNight` on the Night pass; without a registered facility (`:456`) the pass is a strict no-op.

## Observed state changes / rejection codes / score effects

- **source-verified:** each Night, `facilities[i].levelKg` changes by `+generation − drawdown`, clamped to `[0, capacityKg]`; `extendedSystems.manureStorageLastHerdKg` advances to the current herd pool (`:543-548`). An oversized herd with no applications yields positive `fillKg`, so the store fills.
- **Rejection codes:** registration only (`registerManureFacility:297-344`) — `VALIDATION_ERROR`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`; the Night fill itself posts no rejection.
- **Score effect:** none directly; mass reaches NAV only through the registered-facility bucket, and fines post to `fines`/`cash`.

## Gap

The prompt's literal claim ("`dailyManureKg` must fill the store from real herd state") is false in shipped code. Fill is *more* state-derived (herd delta) than the per-head estimator. This is documentation/symbol drift, not a mint.

## Fix direction (prose only)

Rename `herdManureKg`/`manureReconciliation` as the night-fill authority in `lat.md/environmental-systems.md#Manure storage and valorization` and label `dailyManureKg` advisory; keep the dual labelled `manage_manure status` readout. No engine change needed.

**Evidence: source-verified.**
