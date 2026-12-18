# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional**

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## Failure enumeration (each code is specific and non-destructive)

| Failure | Refusal/alert code | Enabling tool / recovery | Source (source-verified) |
|---|---|---|---|
| Full tank / over-capacity delivery | `TANK_FULL` (+ usedL/capacityL/requiredL) | `sell_product {productId:'milk'}` | `registry-livestock.ts:1559–1583`; `livestock-tick.ts:582–590` |
| Cooler-failure event / milk above 4 °C | `COOLER_FAILURE`, `WARM_TANK`, high-severity alert | `manage_dairy` (`service_cooler`/`cool_tank`) | `events.json#cooler_failure`; `dairy-operations.ts#tankDumpNotice`; `observe-alerts.ts:1854–1880` |
| 9 °C full dump | sale `COOLER_FAILURE`/`DUMPED` (`payableMultiplier 0`, 2,500¢ disposal); Night `losses`/`livestock_sales` posting | `manage_dairy` status / `cool_tank`; milk is gone, not converted to cash | `milkOutletBlock` 961/950; `registry-livestock-sales.ts:1259–1265`; `livestock-tick.ts:627–654` |
| Missed pickup | occupancy persists from unsold lots + herd buckets; no phantom milk; `MILK_HOLD`/withdrawal gates if applicable | `collect`, `sell_product` | `dairy-operations.ts#bulkTankOccupancyLitres`; `registry-livestock.ts:1508–1529` |
| Grounded or broken cooler | `COOLER_UNAVAILABLE`, `machineGrounded`/`GROUNDED_CONDITION` | `repair_machine`, `schedule_maintenance` | `dairy-operations.ts#bulkTankServiceable`; `machinery.ts#machineGrounded`, `#machineWorkRateFactor` |
| Failed cold start | `MACHINE_COLD_EXPOSURE`, `coldStartFailureRisk = 0.25` → breakdown hazard | `lay_up_machine`, `repair_machine` | `machinery.ts#coldStartFailureRisk`, `#machineBreakdownProbability`; `machinery-system.ts:2665–2674` |
| Rejected repair | `UNKNOWN_MACHINE`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `INSUFFICIENT_CASH`, `ALREADY_SETTLED` | names `repair_machine`/`orderParts`/`borrow_operating_line` | `machinery-repair.ts` pre-checks; `machinery.ts#repairLedgerOnceKey` |
| Failed auction | `not_sold`, 7,500¢ fee once, `relistCostCents` stamp | `relist_machine_auction` | `machinery-auction.ts:234–286, 390+` |
| Lapsed thermostat | 0.6 cooling-capacity factor; warm tank follows | `calibrate_equipment kind=thermostat` | `dairy-operations.ts#bulkTankCoolerCapacityCPerTick`; `machinery-logistics.ts:85/109` |

## Trace across the recovery gates

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed | source-verified | All recovery actions are registered exactly once (`TOOL_REGISTRY` uniqueness at registry.ts:908) and phase-appropriate (`M/A/E` for `manage_dairy`, `manage_livestock`, repair, auction; `lay_up_machine` in machinery-logistics). |
| Reachable | source-verified | Refusals name the next tool; `availableToolsForState` (registry.ts:1054) applies domain/phase gates only, with no hidden prerequisite for the tank tools. |
| Executed | source-verified | Refusals return the original `state`; successes post through `applyEffects`/`postLedgerEntry` with once-keys; dispatcher applies `normalizeToolArgKeys` (1361) and post-invoke invariants (1620). |
| Effective | partial | No failed cooling leaves milk saleable at full price (`milkAndBlock` TEMPERATURE, graded `milkOutletBlock` multiplier, Night dump loss). **BT-REPAIR-ACCEPTS-MILK** remains: a tank under repair can still accept a collect; see stage 7. |
| Observable | partial | `buildObservation`/`get_dairy_status` report temperature, cooler, dump share and enabling tools; **BT-HEADROOM-OBS** means the observation does not disclose tank fill/headroom, so the next pickup cannot be fully sized from observation alone. |
| Settled / durable | source-verified | Refusals do not debit; once-keyed successes survive retries and ticks (`hasLedgerOnceKey`, `postOnceKeyedLedgerEntry`); invariants on every tick (tick.ts:117). |

## Regression notes

- Retry after a failure rebinds the tank/pickup through `bind_tank`/`collect` with no double-post: collect draws from persisted buckets, and once `productUnits`/lots are consumed a second draw returns `INSUFFICIENT_INVENTORY`.
- A rejected repair/cool/calibrate posts no cash and leaves condition/temperature unchanged.

Back to [pack index](README.md).
