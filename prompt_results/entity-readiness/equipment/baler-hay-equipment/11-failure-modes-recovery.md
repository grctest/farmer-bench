# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional** (each listed guard path has a specific, non-destructive rejection and an actionable enabling tool; source-verified).

## Trace / failure matrix

| Failure mode | Rejection / state effect | Enabling tool | Source (evidence class) |
|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` with reason "implement needs 75 hp but the power unit offers X hp" | `configure_machine` | `machinery.ts#checkMachineConfigure:913–927`; `machine-capability.ts:781–797` (source-verified) |
| Wet / rained-on windrow | `WET_BALING_COMBUSTION_RISK` bale-block notice; order requeued, posted fuel/wear reversed | `manage_forage` (dry/retry), `sell_forage` for salvage | `forage.ts#baleForage:1015–1017`, `#applyForageWorkOrderCompletion:1378–1411`; `scheduler/index.ts#reverseWorkOrderCosts`, `#requeueBlockedWorkOrder` (source-verified) |
| Untrafficable field | `WORK_WINDOW_CLOSED` / `TRAFFICABILITY` at activation; mid-run freeze pauses the order | `manage_work_windows`, `install_tile`, or explicit `trafficOverride` | `work-windows.ts#assessWorkWindow`; `machinery-system.ts:277–304` (source-verified) |
| Missing operator | activation/dispatch refuses unqualified or exhausted hand (`OPERATOR_EXHAUSTED`) | `hire_worker` / `rest_until_fit` | `scheduler/index.ts#operatorQualifiedForOperation`; `carry-over.ts#resume_work_order` checks (source-verified) |
| Combustion-risk bales | Night `FORAGE_COMBUSTION` loss + quality dock; sale blocked with `WET_BALING_COMBUSTION_RISK` | `manage_forage`, `sell_forage` (recover remainder) | `forage.ts#advanceForageNight:824–888`; `markets.ts#sell_forage:788–795` (source-verified) |
| Grounded baler (<40) | `MACHINE_GROUNDED` notice; `machineWorkRateFactor` 0, order paused | `repair_machine`, `schedule_maintenance` | `machinery.ts#machineGrounded`, `#GROUNDED_CONDITION`, `#machineWorkRateFactor`; `machinery-system.ts:335–348,640–648` (source-verified) |
| Broken baler | `outOfService` + `readyTick`; cannot bind or progress | `repair_machine` | `machinery.ts#rollBreakdown`, `#machineRepairQuote`; `machine-capability.ts` bind gate (source-verified) |
| Failed cold start / exposure | `coldStartRiskPct` alert; bounded exposure loss | `refuel` (winter grade), `lay_up_machine` | `machinery.ts#coldStartFailureRisk`, `#machineColdExposureLossPct`; `observe-alerts.ts:1671–1675` (source-verified) |
| Rejected repair | `MACHINE_AT_FULL_CONDITION` / `REPAIR_ALREADY_PENDING` / `INSUFFICIENT_SKILL` / cash check — state unchanged | `repair_machine` with valid args/worker | `machinery-repair.ts:118–235` (source-verified) |
| Full storage | `STORAGE_FULL` with `availableKg`, `nextStorage`, `enablingTool` | `manage_forage` / `sell_forage` | `forage.ts#baleForage:1087–1117` (source-verified) |
| Failed auction | `not_sold`, 7,500¢ fee once, cash otherwise untouched | `relist_machine_auction` | `machinery-auction.ts:234–290`, `relist` entry (source-verified) |

## Gate assessment

- **Exposed / observable** ✅ — `buildObservation` and `noticeEnablingTool` disclose each block and its next tool; `paused_operator` breakdown alerts name both `repair_machine` and `activate_work_order`.
- **Non-destructive** ✅ — every rejection returns the input state unchanged for the failed action; bale blocks reverse posted costs (`reverseWorkOrderCosts`) and requeue (`requeueBlockedWorkOrder`); a rejected bale creates no lot, feed value or cash.
- **Retry safe** ✅ — `equipmentOrderKey`, `repairLedgerOnceKey`, auction terminal statuses and `lastColdExposureDay` prevent double-charge/double-post on retry; rebind re-runs the capability verdict.
- **Recoverable** ✅ — each rejection names a concrete enabling tool; resume clears availability/qualification gates.

Back to the [pack index](README.md).
