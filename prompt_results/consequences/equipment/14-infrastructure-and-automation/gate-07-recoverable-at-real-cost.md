# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `repair_infrastructure_asset` (`assetId`, optional `work_order_id`/`order_id`), `repair_tile` (`fieldId`), `manage_water_ops` (unblock), `service_automation` (`assetId`), `recalibrate_sensor` (`sensorId`), `buy_sensor`, `refuel_generator` (`litres`), `repair_structure`, `protect_flood_assets`, `manage_predation` (install/guardian/hygiene), `retire_enterprise`, `winterise_irrigation`, `repair_burst_pipe`. |
| Registration/availability predicate | Phase `M/A/E`; handler refusals name the enabling tool (`get_infrastructure_status`, `borrow_operating_line`, `buy_sensor`, `install_tile`, ...). |
| Handler | `infrastructure.ts#infrastructureToolEntries` (repair, repair_tile, repair_burst_pipe, refuel_generator, protect_flood_assets); `machinery-repair.ts` (structure repair, sensor recalibration); `operations.ts` (service_automation); `diversification.ts` (retire_enterprise); `predation.ts`. |
| Engine mutation | `repairInfrastructureAsset` sets `conditionPct: 100`, `failed: false`, inspection stamps, clears notice stamps and posts `repairs`/`cash`. `applyInfrastructureConstruction` adds `CONSTRUCT_CONDITION_GAIN_PCT` 10 and stamps `lastConstructWorkOrderId`. `repairTileBlowout` clears `tileBlowout`. `serviceAutomationAsset` restores 100. `recalibrateSensor` lowers drift and raises accuracy. `retireDiversifiedEnterprise` discharges the decommission payable behind a once key. |
| Scheduler/Night caller | Repair is a tool action; the construct path arrives through a completed scheduler work order. The Night burst-repair settlement (`agronomy-charges.ts#settleAgronomyCharges`) is once-keyed by `burstIrrigationRepairOnceKey`. |
| Persisted state | Condition/failed/inspection stamps; ledger; automation condition; sensor drift; power fuel; diversified state and payable. |
| Observation/alert | Post-repair status rows re-read `serviceAvailable`; a second repair returns `PRECONDITION_FAILED`/`NO_REPAIR_NEEDED` instead of charging again. |
| Recovery action | The actions above; each is bounded: cash repair only once per failed episode, construct gain only once per work order id, tile repair only while `tileBlowout`, automation service only below 100, recalibration retains 25% drift (diminishing). |
| Buyer/disposal gate | A repaired asset is priced by the same condition NAV; sale paths stay lien/occupancy gated. |
| Ledger/NAV settlement | Repair debits `repairs` and credits `cash` by the recorded `repairCostCents`; the second call returns before posting. Energy retirement posts disposal proceeds and the decommission discharge once each. |
| Exact source symbol | `infrastructure-assets.ts#repairInfrastructureAsset`, `#applyInfrastructureConstruction`; `automation-assets.ts#serviceAutomationAsset`; `sensor-irrigation.ts#recalibrateSensor`; `diversified-enterprises.ts#retireDiversifiedEnterprise`. |
| Evidence class | source-verified |

## Once-only and bounded recovery

- `repairInfrastructureAsset` returns the state unchanged when `failed !== true && conditionPct >= 100`, so a repeat cannot double-charge; the handler pre-checks the same condition.
- The construct path is keyed by `lastConstructWorkOrderId`: replaying one work order cannot add a second 10-point gain, and a different completed order is a separately paid job.
- `repair_tile` refuses when there is no blowout (`NO_BLOWOUT`), and the Night burst settlement and `repair_burst_pipe` share the `burstCostPosted` marker so the bill posts once.
- Recalibration is deliberately repeatable with diminishing returns (25% residual drift retained), not a free reset; an expired sensor is refused and must be replaced.
- The decommission discharge is once-keyed per asset and refused if cash plus proceeds cannot cover the payable.
- Outlet unblocking is free (`costCents: 0`) - the only zero-priced recovery in scope; it is a self-inflicted state change, not a windfall.

## Verdict

**PASS.** Recovery is reachable, priced by engine state, bounded, and once-only where a replay could double-charge (source-verified).
