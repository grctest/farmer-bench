# Findings and fixes - fuel-logistics farmer

All findings **source-verified**; no runtime probe. Re-audit guard in `README.md`.

## New findings

### FG-1 - Critical - replenished diesel is ungraded and cannot be drawn

`deliverDueFuel` (`src/farmbench/engine/machinery-system.ts:1147`) creates the delivered lot without `fuelGrade`/`grade`, and the `order_input` delivery path (`src/farmbench/engine/input-market.ts`, due-order loop ~1099) does the same. `consumeDiesel` (`machinery-logistics.ts:1477`) reports `grade: persistedFuelGrade(lot)` (null for these lots), and `refuel` refuses the whole call with `VALIDATION_ERROR` ("drawn diesel lot has no persisted fuel grade; refusing to assume summer or winter", ~1085). Only the opening lot `L-001` is stamped summer, so once it is exhausted the fuel loop deadlocks.

- Fix: stamp `fuelGrade` (summer by default, winter when the caller requested and paid the blend) on the delivered lot in `deliverDueFuel` and on `order_input` diesel lots; persist the requested grade on the `fuel_delivery` scheduled item.
- Positive regression: after the opening lot is gone, `refuel machineId=... litres=50` succeeds from a delivered lot.
- Negative regression: a lot stamped `fuelQualityStamp: 'contaminated'` is still refused by `fuelLotExitGate`.

### FG-2 - Medium - `refuel` bypasses supply-shock rationing

`refuel`/`orderYardFuel`/`scheduleFuelDelivery` never consult `supplyShockRationingPct`/`rationedSupplyQuantity`, while `order_input` diesel does (`input-market.ts`). During a diesel rationing shock the yard path can still order up to the 2,000 L tank.

- Fix: apply the same tightest-cap check and partial-fill semantics in `orderYardFuel` and `scheduleFuelDelivery`.
- Positive regression: under a 50% diesel ration a 1,000 L yard order fills 500 L and reports the shortfall.
- Negative regression: no shock leaves the order unchanged.

### FG-3 - Low - cash is written from a field, not the ledger

`scheduleFuelDelivery` (`machinery-logistics.ts:1339`) and `orderYardFuel`/refuel pump path write `finance.cashCents = state.finance.cashCents - costCents` instead of `accountBalanceCents(ledger, 'cash')`. Every other sealed path derives cash from the posted journal; a drift between the field and the ledger would be silently preserved here.

- Fix: re-derive cash from the ledger after posting.
- Positive regression: with a deliberately skewed `finance.cashCents`, the tool returns the ledger balance.
- Negative regression: a normal call returns the same cash as before.

### FG-4 - Low - delivered fuel has no grade disclosure and no unusable-stock alert

The `FUEL_DELIVERED` notice and `refuel` result never state the lot grade, and no alert warns that yard diesel is ungraded. This is the observability half of FG-1.

- Fix: include `fuelGrade` in the delivery notice/result and raise a medium alert for an ungraded diesel lot.
- Positive regression: the notice names the grade; an ungraded lot alerts `manage_storage`.
- Negative regression: a graded lot emits no alert.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 1 | FG-1 |
| High | 0 | - |
| Medium | 1 | FG-2 |
| Low | 2 | FG-3, FG-4 |
