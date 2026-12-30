# Stage 11 — Failure modes and recovery

**Status: partial (most rejection codes are specific; recovery has three gaps).**
Evidence class: `source-verified`.

## Enumerated failure modes

| Failure | Trigger | Code / effect | Enabling / recovery | Evidence |
|---|---|---|---|---|
| Tank full | `usedL > milkCapacityL` at collect | `TANK_FULL` with `usedL`, `capacityL`, `enablingTool: 'sell_product'` | Moot with one herd; over-run is clipped (F-TANK-02) | `registry-livestock.ts:1550-1590` |
| Cooler failure | `cooler_failure` event or `!powerAvailable` | +3 °C/tick; `COOLER_FAILURE` notice; at 9 °C dump + ledger loss | `cool_tank` / `service_cooler` / restore power | `livestock.ts:422`; `livestock-tick.ts:612-655` |
| Milk above 4 °C | `tankDumpShare > 0` | revenue × (1−share) and production × (1−share); `WARM_TANK` notice | `cool_tank`, cooler service, repair of condition (grounded blocks) | `dairy-operations.ts:568`; `registry-livestock-sales.ts:1387` |
| 9 °C dump | `tankDumpShare >= 1` | `productUnits = 0`, `losses`/`livestock_sales` entry, `COOLER_FAILURE` | replace lost inventory; `cool_tank` before next milking | `livestock-tick.ts:631-655,1831` |
| Missed pickup | milk held while uncollected | `milkSpoilageShare` revenue haircut; no explicit "missed" code | `sell_product` | `dairy-operations.ts:648`; `registry-livestock-sales.ts:1415` |
| Grounded / broken cooler | condition < 40, `outOfService`, not delivered, laid up | `COOLER_UNAVAILABLE` on collect; 0 cooler capacity | `repair_machine`; `unlay_machine` / `draw_machine_from_layup` | `dairy-operations.ts:514`; `registry-livestock.ts:1490` |
| Failed cold start | cold exposure | `MACHINE_COLD_EXPOSURE` notice, condition loss, `coldStartRiskPct` | lay up / `repair_machine` | `machinery-system.ts:2722` |
| Rejected repair | any guard | `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `REPAIR_ALREADY_PENDING`, `OPERATOR_EXHAUSTED`, `UNKNOWN_MACHINE`; state untouched | fix prerequisite and retry | `machinery-repair.ts:57-430` |
| Failed auction reserve | hammer < reserve | `not_sold`, one 7,500¢ fee, listing kept | `relist_machine_auction` | `machinery-auction.ts:399-440` |

## Recovery checks

- Rejection codes are specific and non-destructive (handlers return unchanged
  state; ledger posts only after all gates).
- `buildObservation` discloses the next enabling tool for the main dairy alerts
  (`manage_dairy`), but the **notice-level** enabling tool for a warm/failed tank
  is wrong: `NOTICE_TOOL_BY_CODE` maps `WARM_TANK → manage_storage` and
  `COOLER_FAILURE → repair_infrastructure_asset`
  (`src/farmbench/engine/observe-alerts.ts:5725-5726`). See F-TANK-03.
- Retrying a collect does not double-post milk; a sale cannot re-sell a consumed
  lot. The dump ledger at Night is not once-keyed, but only runs once per night.
- **F-TANK-04:** after a lease expiry there is no unbind; the herd can only be
  recovered by acquiring and binding another tank.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Specific, non-destructive codes | Pass | All modes above return before mutation. |
| Next enabling tool disclosed | Partial | Alerts good; notice tool map wrong (F-TANK-03). |
| Retry rebinds tank/pickup without double post | Pass | Once-keyed ledger + consumed inventory. |
| No failed cooling leaves full-price milk | Pass | `milkOutletBlock` and revenue scaling from persisted temperature. |
| Recovery from lease expiry | Fail | No unbind (F-TANK-04). |

## Findings

- **F-TANK-03 (Medium):** wrong `NOTICE_TOOL_BY_CODE` entries for
  `WARM_TANK` / `COOLER_FAILURE`.
- **F-TANK-04 (Medium):** no unbind path; lease expiry leaves a dangling tank id.
