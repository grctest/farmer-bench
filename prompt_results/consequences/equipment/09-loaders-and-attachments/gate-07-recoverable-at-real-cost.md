# Gate 7 — Recoverable at real cost

## Outcome

**Functional (source-verified) for the implemented seams.**

Loader recovery has real, bounded, paid paths: reconfigure, refuel, routine service,
repair, lay-up/unlay, parts/shop, fire cleanup, spill cleanup and construct rework. The
one broken recovery path is infrastructure construct rework: a completed
`construct_infrastructure` order does not settle at completion; the caller must also
invoke `repair_infrastructure_asset(assetId, work_order_id)`.

## Recovery paths and prices (source-verified)

| Fault | Recovery tool | Engine write | Cost | Once-only / bound |
|---|---|---|---|---|
| Wrong attachment (configure only) | `configure_machine` | Refusal, no state change | free refusal | pre-flight |
| Overload (configure only) | `configure_machine` (unless `misuseOverride`) | Refusal; `+25%` hours uplift if overridden | priced via hours | pre-flight |
| Empty tank / dry | `refuel` (yard or elevator pump) | Tank filled; `winterDiesel` set; pump premium 20c/L | diesel quote + premium; ledger fuel_expense/cash | capacity-bounded; `TANK_FULL` refused |
| Tank below reserve | `refuel` | same | same | same |
| Routine service | `schedule_maintenance` then Night `runScheduledMaintenance` (also auto-runs when overdue) | `repairMachine` to 100, resets `lastServiceEngineHours`, `odometerKm` | `machineMaintenanceCostCents` = max(repair quote, NAV uplift) posted `repairs`/`cash`; insufficient cash → `MAINTENANCE_DEFERRED` | once per service; `MAINTENANCE_ALREADY_SCHEDULED` refused |
| Breakdown | `repair_machine` / `manage_shop` | `applyIdempotentRepair` uses `repairCompletionKey(machineId, tick, gain)` | `repairQuoteCents` / dealer quote + parts lead/downtime | duplicate key returns machine unchanged |
| Fire | `repair_machine` + `settleMachineFireCleanup` (auto via `advanceIncidentsNight`) | condition repair + `MACHINE_FIRE_CLEANUP_COST_CENTS = 4500` | repair quote + 4500c cleanup | once-key `machine-fire-cleanup:${fireEventId}`; `INSUFFICIENT_FUNDS` deferred |
| Spill | `settleMachineSpills` (Night, automatic) | contain 2800c then clean `3600 + 15c/L`; `cleanMachineSpill` | losses/cash | once-keys `spill-contain:*`, `spill-cleanup:*`; deferrals noticed |
| Cold exposure | `lay_up_machine` / `unlay_machine` | `applyMachineLayUp`; `MACHINE_LAY_UP_COST_CENTS`; protects next Night | lay-up cost + annual cap 6 nights | `MACHINE_LAID_UP` notice |
| Structure construct defect | `repair_structure` (requires completed construct + loader) | `applyStructureConstruction` restores up to +10 | repair quote; `repair_structure` uses same model | `lastConstructWorkOrderId` + `constructYearIndex` cap; `constructReady` flag |
| Infrastructure construct defect | `repair_infrastructure_asset(assetId, work_order_id)` → `applyInfrastructureConstruction` | +10 condition, `INFRASTRUCTURE_CONSTRUCTED`, clears `failed` when condition > 40 | `costCents: 0` (construct path); or `repairCostCents` direct repair | `lastConstructWorkOrderId` + year cap |
| Tile blowout | `repair_tile` | restores drainage capacity, posts `tileBlowoutRepairCostCents` | cash/repairs | `NO_BLOWOUT` refused |
| Infrastructure direct repair | `repair_infrastructure_asset` (no order) | restores condition 100, clears `failed` | `asset.repairCostCents` | `NO_REPAIR_NEEDED` refused |
| Inspection | `inspect_infrastructure_asset` | may fail asset (−15) | free (run seed required) | `INSPECTION_DEFECT` |
| Reconfigure | `configure_machine` | stamps attachment; switch hours charged to active order | `ATTACH_SWITCH_HOURS` / `HEADER_SWITCH_HOURS`, travel time | cannot self-attach |

## Recovery gap

- **`construct_infrastructure` does not auto-settle at completion.** `applyFieldOperationCompletion`
  returns `state` unchanged for `construct_infrastructure`; only the optional
  `repair_infrastructure_asset` call applies the +10 gain. So the "rework construct"
  recovery for ditches/culverts/lanes/entrances/fences depends on a second tool call the
  player must know about; the notice `INFRASTRUCTURE_CONSTRUCTED` is only emitted from
  that second call. (F-05)
- Re-running construct on the same asset in the same crop year silently applies no gain
  (`constructYearIndex` cap) while still consuming loader fuel/wear/labor. (F-12)

## Gate verdict

- Recovery reachable, bounded and charged once for fuel/service/repair/fire/spill/
  lay-up/infra repair: **yes** (source-verified).
- Construct rework for non-structure infrastructure is **conditional** on an extra
  `repair_infrastructure_asset` call (F-05).
- Evidence class: **source-verified**; runtime not re-probed.

