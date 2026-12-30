# Gate 7 — Recoverable at real cost

**Required proof**: inspection, repair, clearing, service, replacement and decommission are reachable, bounded and charged once without erasing history.

**Verdict**: Partially functional (source-verified).

## Recovery paths

| Recovery | Public tool | Cost | State effect | Once-only mechanism | Evidence |
|---|---|---|---|---|---|
| Inspect asset | `inspect_infrastructure_asset` | free (inspection) | roll failure; stamps `lastInspectedYearIndex/Day` | `INCREASING` overdue resets on inspection; risk re-rolled per day seed | source-verified |
| Repair asset | `repair_infrastructure_asset` | `repairCostCents` (15% of registration for registered assets) | condition 100, `failed` false, notice stamps cleared | returns early when not failed and 100 (`NO_REPAIR_NEEDED`) | source-verified |
| Construct-restore | `repair_infrastructure_asset` with completed construct work order | construct order cost elsewhere; handler charges 0 | +10 condition (cap 100), `constructYearIndex` once/year; clears `failed` if >20 | `lastConstructWorkOrderId` and `constructYearIndex` | source-verified |
| Unblock outlet | `manage_water_ops action:unblock` | free | `outletBlocked=false` | no charge; idempotent value write | source-verified |
| Repair tile blowout | `repair_tile` | `tileBlowoutRepairCostCents` (8% of install cost per acre) | clears `tileBlowout`, restores tile condition; pays bill | requires `tileBlowout===true` | source-verified |
| Protect flood | `protect_flood_assets` | `SANDBAGGING_COST_CENTS = 25,000` | bounded `floodProtected` window (consumed by next exposure) | per-event damage id; protection consumed | source-verified |
| Service automation | `service_automation` | `annualMaintenance × (100-cond)/100` | condition 100 | refuses at 100 (`NO_REPAIR_NEEDED`) | source-verified |
| Refuel generator | `refuel_generator` | yard diesel consumption + delivery shortfall | fuel up to tank cap (`200 L` profile/`100 L` registration) | `TANK_FULL` at capacity | source-verified |
| Recalibrate sensor | `recalibrate_sensor` | 3,500 cents | drift ×0.25, accuracy +50% of residual; refused when expired | `SENSOR_RECALIBRATION_COST_CENTS`; expired → `buy_sensor` | source-verified |
| Replace sensor | `buy_sensor` | catalog cost + owner hours | new active sensor | duplicate active refused | source-verified |
| Sell automation | `sell_automation` | pays `capital × condition/100` to cash | removes asset; rebuilds power from remaining sources | no caller price | source-verified |
| Dispose infrastructure | `dispose_infrastructure_asset` | no cash | removes asset; **does not recompute field derates** (F4) | requires no linked structure | source-verified |
| Retire energy / digester | `retire_enterprise` | priced decommission/disposal | removes site/structure, frees field | once key | source-verified |

## Gaps

- **Runoff stamps have no recovery**: no clear/contain action (F3). Persisting after repair is not a "history preserved" feature because no observable remediation exists.
- **Blocked outlet has no alert** (F6), though unblocking is free and reachable.
- **Dispose asset leaves stale field service derate** (F4).
- **Energy sites have no service/repair path**; only storm/flood damage can reduce condition and no action restores it (F8).
- **Digester revenue is tool-only** (F7).

## History preservation

- `repairInfrastructureAsset` clears `failed` and notice stamps; it does not keep a failure history log (no event record beyond the notice). `get_infrastructure_status` reports current state only. This matches "no free reset" but the history of prior failures is not queryable.
- `sensorRecalibrationEffect` keeps 25% of drift, so recalibration never fully erases history.
- `sellAutomationAsset` keeps condition-derived proceeds and removes only the asset; other generators preserved.

## Evidence

Source-verified. No runtime probe.
