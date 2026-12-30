# Stage 12 — Failure modes and recovery

**Verdict: guards are specific and non-destructive in source.**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Forced failure | Code / behaviour | Enabling tool | Class |
|---|---|---|---|
| 28-day lead not cleared | `LEAD_TIME_AFTER_PLANTING_WINDOW` / `LEAD_TIME_EXCEEDS_HORIZON` before cash moves; undelivered unit fails the verdict `MACHINE_NOT_DELIVERED` | `buy_machine` (or `{used:true}`) | source-verified |
| Wrong crop scope | `CROP_SCOPE_MISMATCH` on activation/dispatch | `plant_field` | source-verified |
| No seed inventory | Order stays queued, `SEED_INVENTORY_SHORTFALL`; no cash or stand mutation | `order_input` | source-verified |
| Mud / frost | Paused `TRAFFICABILITY` / `WORK_WINDOW_CLOSED` at dispatch/resume | `manage_work_windows` / `end_day` | source-verified |
| Unqualified operator | `NOT_CERTIFIED` / `INSUFFICIENT_SKILL` / tier gate `TIER_NOT_QUALIFIED` | `manage_workforce` / `train_worker` | source-verified |
| Dry tank | Order pauses `machine refuel — tank dry`; no wear applied on the dry tick | `refuel` | source-verified |
| Grounded machine | Verdict `MACHINE_OUT_OF_SERVICE` / `MACHINE_GROUNDED` notice | `repair_machine` | source-verified |
| Overdue calibration | `PLANTER_UNCALIBRATED` notice + 12% population error at completion | `calibrate_equipment` | source-verified |
| Overdue service | `DUE_SERVICE` verdict; `SERVICE_DUE` notice | `schedule_maintenance` | source-verified |
| Cold start | `COLD_START_REFUSED` | `refuel` (winter diesel) | source-verified |
| Rejected repair quote | Specific refusal before any ledger entry | `repair_machine` | source-verified |
| Rejected sale | Leased machine refused; caller price ignored via `ignoredArgs` | `sell_machine` / auction tools | source-verified |
| Grounded / laid-up implement mid-order | Verdict re-runs every tick and pauses with the reason; `applyMachineWear` also pauses the order when a machine crosses 40 | `repair_machine` / `unlay_machine` | source-verified |

## Recovery and invariants

- Rejections return before any mutation: the buy/lease lead guards, the crop-scope
  verdict and the repair quote all check first, then post once.
- A failed reserve at auction posts the flat 7500 c failed-sale fee once and leaves
  the machine intact for `relist_machine_auction`.
- `assertStateInvariants` runs on post-invoke state from the dispatcher
  (`src/farmbench/runner/dispatcher.ts`) and on the tick, so a guard path cannot
  leave a half-applied planting or unbalanced ledger.
- Seed consumption is idempotent per work-order id
  (`extendedSystems.inputMarketSeedConsumption.workOrderIds`), so a retry cannot
  double-draw the hopper.

## Notes

- No path in the reviewed planter flow mints cash or duplicates the machine: ids
  are issued from the persisted set, duplicate acquisition is refused, and a sold
  machine's id is detached from bindings.