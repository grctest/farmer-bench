# Due window

**Verdict: GUARDED (pure gate).** Preventive work is bounded to an inclusive due window; no anytime-claim path was found in this repair seam.

## Design intent

[[lat.md/machinery-labor.md#Inputs and upkeep]]: "done items and items still inside their due window accrue nothing: `dueWindowOpen` gates the clock." [[lat.md/machinery-labor.md#Shop, parts and preventive maintenance]]: `maintenanceDue` combines machines past `machineHoursUntilService` with dated infrastructure inspections, "so an inspection cannot be satisfied by an hour-based service."

## Source trace (source-verified)

- `src/farmbench/engine/upkeep.ts:149-152` `dueWindowOpen(item, day)` calls `assertInteger(day, 'day')` then returns `day >= item.dueStartDay && day <= item.dueEndDay`.
- `src/farmbench/engine/upkeep.ts:141-145` `UpkeepItem` carries `dueStartDay`, `dueEndDay`, `status` and optional `deferredFromDay`, so the window is persisted rather than caller-recomputed.
- `src/farmbench/engine/shop.ts:203-229` `maintenanceDue` emits machine items with `hoursUntilService`/`dueInHours` and infrastructure items with `dueInHours: null`; `:283-286` `openRepairJob` classifies a job as `service` when explicitly requested **or** when `machineHoursUntilService(machine) <= 0`.
- `src/farmbench/engine/shop.ts:353-359` only a `service` job resets `lastServiceEngineHours`/`odometerKm`/`maintenanceScheduled`; a plain `repair` cannot clear the service clock.
- `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` and `upkeep.ts:271-282` `deferralTradeoff` tie the debt clock to `deferredFromDay` rather than to an arbitrary claim day.

## Observed state changes / rejection codes (source-derived)

- A day outside `[dueStartDay, dueEndDay]` makes `dueWindowOpen` false, so no deferral/accrual transition is justified by that window.
- An hour-based machine service cannot satisfy a dated infrastructure inspection: the two item kinds are emitted separately by `maintenanceDue` (`shop.ts:208-229`).
- `assertInteger(day)` throws a `TypeError`-class boundary error for a fractional day; there is no silent coercion.
- Score effect: none directly from the predicate; it governs whether debt accrues and therefore whether asset haircuts apply.

## Assessment

The due-window gate is real and state-backed. No finding beyond the ruleset caveat shared with [upkeep-debt.md](upkeep-debt.md).
