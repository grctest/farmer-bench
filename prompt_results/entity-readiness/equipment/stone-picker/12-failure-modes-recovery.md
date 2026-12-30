# 12 — Failure modes and recovery

Stage verdict: **Fully functional (source-verified)**.
No runtime probe was performed.

## Guard matrix

| Guard | Trigger | Rejection / pause | Non-destructive? | Next enabling tool | Evidence |
|---|---|---|---|---|---|
| Mud / saturated | `field.trafficable === false` | scheduler pauses order (`field not trafficable`) | yes (state, order kept) | `get_field_status` / `advance_one_day` / `trafficOverride` | `scheduler/index.ts`; `soilTrafficabilityReason` |
| Frost / frozen | temperature < 2 °C or frozen work tick | scheduler pauses untrafficable field; machinery tick pauses `FROZEN_GROUND` | yes | `get_field_status` | `machinery-system.ts`; `scheduler/index.ts`; `machineCapabilityVerdict` cold gate |
| Missing power unit | `machineId` omitted on activation | `VALIDATION_ERROR {field:'machineId'}`; `NO_CAPABLE_EQUIPMENT` on a bare tractor | yes | `buy_machine` / `configure_machine` | `activateOperationWorkOrder`; `machineCapabilityVerdict` |
| Power unit too small / wrong implement | hp < 75 or capability mismatch | `IMPLEMENT_INCOMPATIBLE` with required/offered hp | yes | `configure_machine` / `buy_machine` | `checkMachineConfigure`; `machineCapabilityVerdict` |
| Unqualified operator | missing `machine_operator` specialty or skill | `INSUFFICIENT_SKILL` / `NO_OPERATOR` | yes | `manage_workforce` / `train_worker` | `operatorQualifiedForOperation`; activation preflight |
| Dry tank | usable fuel below first-session burn | `FUEL_RESERVE_INSUFFICIENT` / `FUEL_EMPTY`; mid-pass dry pauses order | yes | `refuel` | activation preflight; `fuelBurnAgainstReserve`; machinery tick |
| Grounded machine | condition < 40 | `MACHINE_OUT_OF_SERVICE {reason:'grounded_until_serviced'}`; `MACHINE_GROUNDED` notice | yes | `repair_machine` / `schedule_maintenance` | `machineCapabilityVerdict`; `machineGrounded` |
| Overdue service | 100 h / 500 km reached | `DUE_SERVICE`; `SERVICE_DUE` notice | yes | `schedule_maintenance` | `machineServiceOverdue`; `runScheduledMaintenance` |
| Cold start | summer diesel in freeze | `COLD_START_REFUSED` | yes | `refuel` (winter grade) | `machineCapabilityVerdict`; `coldStartFailureRisk` |
| Field below stone ceiling | `stoneLoad <= ceiling` | `BELOW_STONE_CEILING {fieldId, stoneLoad, ceiling}` | yes (no order created) | `get_field_status` | `createOperationWorkOrder` |
| Laid up | `layUpYearIndex === current` | `MACHINE_LAID_UP` | yes | `unlay_machine` | `machineLaidUpForYear` |
| Lease expired | expiry day reached | `MACHINE_NOT_DELIVERED {reason:'lease_expired'}` | yes | `buy_machine` | `machineCapabilityVerdict`; `resolveMachineBinding` |
| Rejected repair quote | full condition / pending / no parts / no cash | specific code; no ledger or inventory write | yes | `repair_machine` / `schedule_maintenance` / `borrow_operating_line` | `repair_machine` ordering |
| Rejected sale | leased / in use / lien / herd bound | `LEASED_MACHINE` / `MACHINE_IN_USE` / `SALE_REQUIRES_LIEN_RELEASE` | yes | sell/auction with guards cleared | `sell_machine`; `machinery-auction.ts` |
| Duplicate purchase | second `buy_machine` for same equipment | `DUPLICATE_EQUIPMENT` | yes | `sell_machine` | `buy_machine` |
| Idempotent purchase replay | repeat same order | `OK` with `idempotentReplay`; no second asset | yes | — | `buy_machine` |
| Double booking | machine/operator held by another live order | `MACHINE_BUSY` / `OPERATOR_BUSY` | yes | `cancel_work_order` | `boundMachineIds` / `boundOperatorIds` |
| Pass half-apply | dry/traffic/breakdown mid-pass | order paused with progress retained; `advanceWorkOrder` idempotent on replay | yes | resume | scheduler pause + `resumeWorkOrder` |

## Trace

- All guards execute **before** the mutating write in their handler (create
  order, activate, repair, sale), or pause an already-progressed order while
  preserving progress. Ledger posts are one-shot (`postOnceKeyedLedgerEntry`,
  `hasLedgerOnceKey`).
- Rejections return a stable `code` and `data`; the dispatcher only accepts
  codes registered in `isKnownToolCode` and runs `assertStateInvariants` on the
  returned state (`src/farmbench/runner/dispatcher.ts`).
- No guard returns a normalised/clamped state that could mint cash or duplicate
  assets; the `validateToolArgs`/`normalizeToolArgKeys` layer has already
  stripped caller naming of machine ids on acquisition.

## Observations

- Pause reasons persist on the order; `get_action_capacity` and the machine
  observation name the governing constraint and enabling tool.
- `STONE_PICK_POOR_CONDITION` (wet/frozen completion) is a notice, not a
  rejection; it discloses `manage_work_windows` so the next pass picks a dry
  window.
