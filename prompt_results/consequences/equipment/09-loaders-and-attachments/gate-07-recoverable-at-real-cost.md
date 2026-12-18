# Gate 7 - Recoverable at real cost

**Verdict: PARTIAL.** Refuel, service, repair, parts/shop, structure repair, infrastructure inspect/repair, tile repair and construct rework are reachable, bounded and charged once. Spill cleanup, loader-incident recovery and misuse rework are not reachable, and a construct "defect" has no state to rework.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | `refuel` (73), `schedule_maintenance` (47, E), `repair_machine` (46), `manage_shop` (parts/repair jobs), `repair_structure` (46.5), `repair_infrastructure_asset` (59.93), `inspect_infrastructure_asset` (59.92), `repair_tile` (60.02), `unlay_machine` (72.85), `draw_machine_from_layup`, `respond_to_incident`, `configure_machine` |
| Registration/availability predicate | Phase gates; repair requires a damaged machine; structure repair requires `constructReady === true` and the matching completed construct order; infrastructure construct restore requires a completed construct order bound to the asset |
| Handler | `refuelToolEntry`; `machineryToolEntries`; `repairToolEntries`; `infrastructureToolEntries` |
| Engine mutation | Fuel tank/lot draw; `repairMachine` condition + resale; `applyIdempotentRepair`/`lastRepairKey`; structure condition/resale/`constructReady: false`; asset conditionPct/failed/construct stamps; tile blowout cleared |
| Scheduler/Night caller | `completeReadyRepairs`; `runScheduledMaintenance`; `settleMachineFireCleanupsAtNight` |
| Persisted state | fuelTankL, condition, resale, lastServiceEngineHours, odometerKm, lastRepairKey, structure condition/constructReady, asset conditionPct/failed/lastConstruct*, drainage blowout |
| Observation/alert | Notices name the recovery tool; status tools expose condition, quote and enabling tool |
| Recovery action | Listed above |
| Buyer/disposal gate | Repaired value feeds the same sale/NAV basis; no caller price can raise it |
| Ledger/NAV settlement | Repairs debit + cash credit (parts inventory credit where applicable); service quote floored at the NAV uplift; fire cleanup once-keyed; construct restore posts no second cash charge |
| Exact source symbol(s) | `src/farmbench/engine/machinery.ts#repairMachine`, `#machineRepairQuote`, `#applyIdempotentRepair`, `#repairCompletionKey`; `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset`, `#applyInfrastructureConstruction` |
| Evidence class | source-verified |

## Cost/boundedness evidence

- `repair_machine` computes one `machineRepairQuote` (`partsCents + labourCents` = repairs debit), checks a ledger once key (`hasLedgerOnceKey`), and applies the condition gain only if not already settled; a retry returns `ALREADY_SETTLED`. source-verified.
- `repair_structure` prices `assetFullConditionValueCents(structure) x gainApplied / 100` (default gain 20, cap 25), refuses at full condition, and flips `constructReady: false` so the free construct leg cannot be reused by the same order. A *new* construct order can still re-arm it (F-09-A04).
- `repair_infrastructure_asset` without a work order charges the asset's persisted `repairCostCents` and restores 100; with a completed construct order it applies +10 at no second cash charge and stamps `lastConstructWorkOrderId` so the same order cannot pay twice.
- Fire cleanup is once-keyed per fire event (`machine-fire-cleanup:<eventId>`), and the condition repair is a separate `repair_machine` charge; a second `respond_to_incident` cannot double-post.
- `repair_tile` clears the blowout; a second call is `NO_BLOWOUT`, so the charge is once per blowout by state.
- `unlay_machine` charges the published 8,500c and clears every lay-up stamp; `draw_machine_from_layup` is the free availability draw-out path.

## Recovery that is not reachable

- Machine spill: `settleMachineSpills` can only price a spill that exists; `recordMachineSpill` has no caller, so contain/clean is dead and `SPILL_CLEANUP_DEFERRED` can never appear for a loader.
- Loader tip/rollover: `LOADER_INCIDENT_INJURY_DAYS`, `LOADER_INCIDENT_FATIGUE_GAIN` and `loaderReturnToService` are never consumed, so there is no incident to recover from.
- Misuse: `CONSTRUCT_MISUSE_HOURS_UPLIFT_PCT` is returned in the configure response but never charged, so there is nothing to repair.
- Construct defect: no defect field exists on structures or infrastructure assets, so rework is the ordinary +10 construct gain.

## Positive/negative scenarios

- Positive: a broken loader (`outOfService`) is repaired once; the second identical call returns `ALREADY_SETTLED` and cash does not move again.
- Negative: `repair_structure` without a completed construct order on that structure returns `PRECONDITION_FAILED` naming `start_work_order`/`activate_work_order`.
- Negative (gap): no tool can clear a spill or a loader injury because neither can be created.
