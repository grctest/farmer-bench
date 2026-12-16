# Fuel-logistics farmer — agent readiness audit (v6)

**Persona:** fuel quartermaster. Edge is supply and price, not repair: bulk-tier buying, yard reserve, delivery timing, burn accounting.
**Verdict: Partially functional.** Technical support: the purchase/delivery/burn loop is wired, but the yard-to-machine draw is blocked once delivered fuel is used. Economic result: not established (no authorized runtime probe; persona profitability is not proven).

## Audit basis

- Seed / ruleset / opening / horizon: documented standard ruleset, default opening scenario, 365-day horizon. No fixed-seed dispatcher probe was authorized, so every runtime claim below is `source-verified` or `committed-artifact`, never `runtime-probed`.
- Docs consumed: `lat.md` (all non-test docs, structurally), root `README.md`, `CHANGELOG.md`; targeted sections: machinery-labor, scheduler, events-markets, finance, scoring, tool-catalog, tool-plumbing.
- Source traced from `TOOL_REGISTRY` → `refuelToolEntry` → `orderYardFuel`/`scheduleFuelDelivery` → `deliverDueFuel` → Night burn (`machinery-system.ts`) → `postWorkOrderCosts` → ledger/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Bulk tiers and purchase | partially functional | [stage-2-bulk-tiers-and-purchase.md](stage-2-bulk-tiers-and-purchase.md) |
| 3 | Yard and machine reserves | partially functional | [stage-3-yard-and-machine-reserves.md](stage-3-yard-and-machine-reserves.md) |
| 4 | Delivery | partially functional | [stage-4-delivery.md](stage-4-delivery.md) |
| 5 | Burn accounting | partially functional | [stage-5-burn-accounting.md](stage-5-burn-accounting.md) |
| 6 | Shock cover | partially functional | [stage-6-shock-cover.md](stage-6-shock-cover.md) |
| 7 | Profit and repeatability | not functional | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Findings (ranked; full detail in [findings-and-fixes.md](findings-and-fixes.md))

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| FL-1 | Critical | Delivered diesel lots carry no persisted fuel grade, so the yard draw refuses them and the tank is unusable for machine refuel after opening stock | `src/farmbench/engine/machinery-system.ts#deliverDueFuel`, `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` |
| FL-2 | High | `refuel`/`orderYardFuel`/`scheduleFuelDelivery` ignore supply-shock rationing at order time while `order_input` diesel applies it | `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery`, `src/farmbench/engine/input-market.ts#placeInputOrder` |
| FL-3 | Medium | Yard delivery and pump refuel write `finance.cashCents` directly beside the ledger posting instead of deriving from posted balance | `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` |
| FL-4 | Medium | No enforceable yard reserve floor: yard stock can be drawn to zero; reserve semantics exist only for machine tanks | `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L` |
| FL-5 | Medium | A machine never refueled has no on-board tank: scheduler still charges fuel to cash but the dry-order stall/reserve regime never applies | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` |
| FL-6 | Low | Pump fuel posts to `fuel_expense` while work-order burn posts to `fuel`; the two tracks don't reconcile | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` |
| FL-7 | Low | `orderYardFuel` reports `litres: 0` and `grade: 'summer'` even though a prefixed delivery was scheduled | `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel` |
| FL-8 | Low | `fuelDeliveryCostCents` floors the per-litre base at 120c, so a catalog/shock quote below the fallback never reaches the delivered price | `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` |

Resolved since the dated audit: F1 (`postWorkOrderCosts` now shares `dieselQuoteCentsPerL` and `fuelConsumptionPosting`). Still open: F2 (→ FL-2), F3 (→ FL-3).

See [verification.md](verification.md) for evidence classes and limits.
