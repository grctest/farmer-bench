# Gate 7 — Recoverable at real cost

Evidence class: **source-verified** (no runtime probe).

## Recovery actions

| Consequence | Recovery action | Cost rule | Bounded? | Once-only? |
|---|---|---|---|---|
| Structure storm/wear damage | `start_work_order operation=construct structureId=...` → completed construct gains 10 pct (free, machine/operator time) → `repair_structure` (needs `constructReady`) gains up to 25 pct at cost = fullResaleBasis × gain / 100 | full-condition basis, not written-down resale | max 25 pct/call, condition ≤100, total cost ≤ cash | construct completion railguards `lastConstructWorkOrderId`/`constructYearIndex`; `repair_` sets `constructReady=false`; repair has no explicit once-key but requires a fresh construct order |
| Storm/flood protection | `protect_flood_assets` | 25,000c sandbag when no active flood window; 0 with one | one exposure night consumed (`floodProtectedThroughDay`) | per-call flag sets stamp; `applyFloodAssetExposure` clears after one night |
| Infrastructure asset failure | `repair_infrastructure_asset` | `asset.repairCostCents`, or 0 with a completed construct work order | restore 100 / clear `failed` | `lastConstructWorkOrderId` guard for construct path |
| Fuel tank leak | repair `fuel_tank` structure → stops leak | containment 850c/L + cleanup 1,200c/L | one posting per tank-year-day | once-key `fuel-tank-leak:<tank>:<year>:<day>` |
| Refuel / reserve | `refuel` or `refuel_generator` | diesel quote + 15c/L fee − bulk tier; generator refuel from yard stock, shortfall bought | tank capacity; machine reserve floor 5 L | `scheduleFuelDelivery` creates one scheduled order |
| Grid outage | `refuel_generator` + generator; `report_grid_outage` ends by countdown | generator fuel burned per carried night | outage ≤30 nights | `advancePowerNight` decrements once/tick; fuel cost ledger posted per night (no once-key; tick count is the day boundary) |
| Greenhouse fault | `manage_greenhouse action=service` | 2,500c | 1 service/day (`lastServiceOrdinal`) | stamped; clears fault; otherwise self-clear books 1,500c residual debit once at expiry |
| Greenhouse stimulus | `manage_greenhouse action=scout/beneficials` | 1,000c scout | `MAX_STICKY_COUNT`, release cap | yes |
| Protected structure | `repair_structure` (same construct gate) | same full-basis cost | condition ≤100 | same |
| Incident | `respond_to_incident` actions | playbook cost, ×1.5 if escalated | `MAX_INCIDENT_ACTIONS`; unmitigated loss capped `MAX_UNMITIGATED_LOSSES` | `incidentResponseOnceKey` per action; `incidentLossOnceKey` per deadline |
| Fire | `repair_machine` + Night `settleMachineFireCleanup` | repair quote; cleanup `MACHINE_FIRE_CLEANUP_COST_CENTS` | single cleanup per fire | `machineFireCleanupOnceKey` |
| Energy site | `settle_energy_contracts` (annual) | revenue only; site repair via structure repair | settlement day `ENERGY_SETTLEMENT_DAYS` | `energySettlementOnceKey` per site-year |

## Cost-boundedness check

- Structure repair cost is computed from the stable full-condition basis
  (`assetFullConditionValueCents`), not the written-down resale, so a repair cannot mint NAV.
  Returned fields include `valueBasisCents`, `netNavCents`, `partsCostCents`
  (see machinery repair doc at `machinery-repair.ts:470-500`; structure path at 570-650).
- Repair requires a completed loader construct work order, so there is no free repair and repeated
  repairs cost a fresh construct cycle plus machine-hours (`constructReady` is cleared).
- `protect_flood_assets` with no active flood window refuses unless `payForSandbags: true` and then
  posts exactly `SANDBAGGING_COST_CENTS` once per call.

## Gaps

- `repair_structure` has no per-day idempotency key; its safety relies on the `constructReady` state
  flag and `STRUCTURE_AT_FULL_CONDITION` refusal. Two calls in the same tick after a single
  construct would return `STRUCTURE_AT_FULL_CONDITION` on the second only if the gain already hit 100;
  otherwise a second `repair_structure` in the same tick would add up to 25 more for a proportional
  second charge (not double-charging the same gain, but it does mean the 25 pct cap is per call, not
  per day). This is a Minor efficiency/regression note, not a money-mint.
- Service/residual on greenhouse and incident costs are correctly single-posted.

## Evidence

`source-verified`: `machinery-repair.ts:502-650`; `infrastructure.ts:319-445,788-1035`;
`greenhouse-climate.ts:726-784`; `emergency-response.ts:489-690`; `fuel-pricing.ts:192-313`;
`power-system.ts:427-520`.