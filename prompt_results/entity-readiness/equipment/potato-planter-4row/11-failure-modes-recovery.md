# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional** (source-verified). Guard paths are specific and non-destructive; no cash mint, duplicate asset, half-applied planting or stranded queued order was found in static traces.

## Evidence matrix

| Guard forced | Rejection code / behavior | Next enabling tool | Source symbol | Class |
|---|---|---|---|---|
| New order cannot clear 28-day lead / final planting day | `LEAD_TIME_AFTER_PLANTING_WINDOW` (discloses 28, day 140, alternative `buy_machine {used:true}`); `LEAD_TIME_EXCEEDS_HORIZON` | `buy_machine` | `machinery.ts#latePlantingWindowVerdict`, `#buy_machine` 970–985 | source-verified |
| Duplicate asset acquisition | `DUPLICATE_EQUIPMENT` (or `DUPLICATE_MACHINE`) | `sell_machine` | `machinery.ts#duplicateEquipmentAcquisition`, 958–969 | source-verified |
| Wrong crop scope on plant | `CROP_SCOPE_MISMATCH` | `plant_field` | `machine-capability.ts#machineCapabilityVerdict` 801–828 | source-verified |
| No seed inventory | `INSUFFICIENT_INVENTORY`, order stays queued | `order_input` | `scheduler/index.ts:1471–1472`; `input-market.ts#requireSeedInventoryForPlantOrder` | source-verified |
| Fractional seed quantity | `VALIDATION_ERROR` "whole-number quantity" | correct `seedUnits` | `input-market.ts:1441–1453` | source-verified |
| Mud / frost / forced ground | `FROZEN_GROUND` pause (or priced `trafficOverride` continuation) | `get_field_status`, `manage_work_windows`, `install_tile` | `machinery-system.ts:275–304, 626–637` | source-verified |
| Unqualified operator | `TIER_NOT_QUALIFIED` at purchase; `OPERATOR_EXHAUSTED`/qualification refusal at activation | `manage_workforce`, `hire_worker`, `rest_worker` | `equipment-acquisition.ts#machineTierAllowedFor`; `machine-capability.ts`; `scheduler/index.ts#operatorQualifiedForOperation` | source-verified |
| Dry tank / low reserve | `FUEL_RESERVE_LOW` notice, order paused `machine refuel — tank dry`, no wear that tick | `refuel` | `machinery.ts#lowFuelReserveObservation`; `machinery-system.ts:511–517, 588–600` | source-verified |
| Grounded machine | order paused `machine grounded — service required`, `MACHINE_GROUNDED` notice | `repair_machine`, `schedule_maintenance` | `machinery-system.ts:335–343, 541–552, 638–648` | source-verified |
| Overdue calibration | `PLANTER_UNCALIBRATED` notice (stand consequence on whole-field only — see stage 4) | `calibrate_equipment` | `machinery-system.ts#applyCalibrationConsequences` 1313–1326 | source-verified |
| Overdue service | `SERVICE_DUE`, `MAINTENANCE_DEFERRED` on cash short | `schedule_maintenance`, `borrow_operating_line` | `machinery-system.ts#runScheduledMaintenance` 2694–2747 | source-verified |
| Cold start / lay-up | `MACHINE_LAID_UP`, `FROZEN_GROUND` on calibration, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED` | `lay_up_machine`, `unlay_machine`, `end_day` | `machinery-logistics.ts#layUpToolEntry`, `#calibrateToolEntry`; `machinery.ts#coldStartFailureRisk` | source-verified |
| Rejected quote / sale | `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `PARTS_UNAVAILABLE`, `ALREADY_SETTLED`, `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` | `manage_shop`, `release_lien`, `cancel_work_order` | `machinery-repair.ts`, `machinery.ts#sell_machine`, `lender.ts#lienSaleGuard` | source-verified |

## Complete end-to-end trace

- **Public tools / actions / schemas.** Every guard above is emitted by a registered, provider-visible handler with a generated or hand-written closed schema; caller-supplied money/capacity/date labels are echoed in `ignoredArgs` where applicable (`IGNORED_SELL_MACHINE_PRICE_KEYS`, `machinery.ts:619–630`).
- **Registration / availability.** Guards run inside the handler before any state write; `valueBasisCents`/price overrides cannot bypass the engine authority.
- **Handler.** Each rejection returns `{state: <unchanged or safely paused>, code, data: {reason, enablingTool}}`. Idempotency markers (`equipment_order:*`, `repairLedgerOnceKey`, auction listing stamps) prevent replay from minting cash or duplicating the asset.
- **Engine mutation.** On rejection, the machine/inventory/cash state is unchanged (or only a `pausedReason` is stamped for weather/breakdown/dry-tank); on retry after the enabling action, the same order resumes via `resume_work_order` with a fresh operator gate.
- **Scheduler/Night caller.** `createMachinerySystem` re-checks each active order every tick and pauses on grounded/broken/dry/frozen; `completeReadyRepairs` resumes the persisted paused order ids at `readyTick`.
- **Persisted state / invariants.** `assertStateInvariants` runs post-invoke from the dispatcher (`dispatcher.ts:1618–1625`) and on ticks; cash equals ledger balance, ledger balanced, machine references resolve.
- **Observation/alert.** Every notice carries a stable once-key and an enabling tool; `observe.ts`/`noticeEnablingTool` normalize hints so no phantom tool is advertised.
- **Ledger/NAV settlement.** No partial posting: cash moves only through balanced ledger entries with once-keys; a failed reserve, rejected quote or late order posts nothing (or exactly the published flat fee once).
- **Exact symbols.** `runner/dispatcher.ts#invokeToolCore`; `engine/state/invariants.ts#assertStateInvariants`; `engine/machinery.ts#machineDelivered`, `#machineGrounded`, `#lowFuelReserveObservation`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `tools/registry/machinery.ts#buy_machine`, `#sell_machine`; `tools/registry/machinery-repair.ts#repair_machine`.

## Best/worst / non-destructive proof

- **Best:** each refusal leaves state intact and names the exact next tool; retry after satisfying the gate succeeds against the same order/asset.
- **Worst (and safe):** a caller forging `machineId`, `price`, `seedUnits` as a fraction, a warm `forecastMinC`, or a potato field label on a corn order is either ignored (`ignoredArgs`) or refused with a specific code; no cash is minted and no asset is duplicated.

Back to [index](README.md).
