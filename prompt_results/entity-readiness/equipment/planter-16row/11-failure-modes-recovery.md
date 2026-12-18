# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all refusal codes are named and registered in `tool-codes.ts` |
| Reachable | PASS | each gate is evaluated before any state/cash/stand write |
| Executed | PASS | handlers return unchanged `state` on rejection |
| Effective | PASS | no rejected order creates a stand or moves cash |
| Observable and recoverable | PASS | enabling tools on enabling-tool map and in result `data` |
| Settled and durable | PASS | once-keys guard retries; invariants validate state after success |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace / failure catalogue

| Failure | Specific code | Non-destructive behavior | Next enabling tool (source) |
|---|---|---|---|
| T2 gate not satisfied | `TIER_NOT_QUALIFIED` | `buy_machine`/`lease_machine` return state unchanged | `manage_workforce` `certify` `equipment_training` (machinery.ts:853–865, 1706) |
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` | configure/activation refuse before stamping | remove/replace tractor (machinery.ts#checkMachineConfigure:918–926) |
| Untrafficable/frozen field | `FIELD_NOT_TRAFFICABLE` / `FROZEN_GROUND` | order stays queued; no stand, no cash | `end_day` (waiting for thaw) / explicit `trafficOverride` (planting.ts:886–896; observe-alerts.ts:4414, 4431) |
| Empty seed supply | `SEED_INVENTORY_SHORTFALL` | seed not debited, order queued, no stand | `order_input` (scheduler/index.ts:1465–1475) |
| Overdue calibration | `PLANTER_UNCALIBRATED` (notice) | stand penalised, not blocked | `calibrate_equipment` (machinery-system.ts:1313–1326; observe-alerts.ts:4431) |
| Grounded/broken planter | grounded refusal / `outOfService` + `readyTick` | order paused, no acres advanced | `repair_machine`, `activate_work_order` (machine-capability.ts:185, 641; tools.md#Observations) |
| Mid-window downtime | paused operator order with `machine breakdown` | aces unplanted, order held | `repair_machine` then `activate_work_order`; resume list persisted (`repairResumeWorkOrderIds`) |
| Failed cold start | `COLD_START_REFUSED` | machine cannot be bound; no work | `refuel` with winter diesel (machine-capability.ts:270–289) |
| Rejected repair | `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_CASH`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `ALREADY_SETTLED` | all checks precede ledger/parts; no debit | `borrow_operating_line` / `manage_workforce` / `order_input` (machinery-repair.ts:92–351) |
| Failed auction reserve | `not_sold` listing + 7,500¢ fee once | no machine removal, no sale cash | `relist_machine_auction` (machinery-auction.ts:234–286) |

- **Retry semantics.** `invokeTool` idempotency key combines `callId` + content hash; a retry with the same arguments returns the replay result without a second mutation (`tools.md#Dispatcher sessions`). Work-order rebinding at `resume_work_order` re-checks operator/machine gates (`scheduler.md#Carry-over and resume`).
- **No double-charge/double-plant.** Seed `seedSettled`, repair `repairLedgerOnceKey`, buy `equipment_order:` marker, auction once-keys and `createCropStand` order-id replay guard all bind settlement to one order/machine/day.
- **Observation.** `buildObservation` publishes alerts/deadlines/opportunities with normalized `tool + action` references via `noticeEnablingTool`/`resolveEnablingTool` (`tools.md#Tool contracts and perception`), so a text-only agent sees the next action.
- **Exact symbols / evidence.** listed in the table plus `runner/dispatcher.ts#invokeToolCore`/`#invokeTool`, `tool-validation.ts#validateToolArgs`, `enabling-tool-integrity.ts`, `observe-alerts.ts#noticeEnablingTool`. **Source-verified.**

## Entity-specific checks

- Each enumerated failure has a specific code and a non-destructive path; none mints cash, a machine or a stand on rejection.
- A retry rebinds tractor/seed/operator through the same capability and seed gates rather than trusting caller labels.
- No runtime probe: codes and gate order are source-derived only.

## Findings

None open at this stage.

Back to the [pack index](README.md).
