# Stage 12 — Failure modes and recovery

**Stage verdict: Fully functional.** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed. Guard paths below are traced from source; they were **not** runtime-fired.

## Evidence matrix

| Forced guard | Rejection / recovery | Evidence (file / symbol) | Class |
|---|---|---|---|
| Non-trafficable soil | `WORK_WINDOW_CLOSED` / `TRAFFICABILITY` with enabling tool; `trafficOverride` continues with priced wear/fuel | `tools/registry-work-orders.ts` lines 1058–1074; `work-windows.ts#workWindowGate`; `machinery.ts#weatherWearMultiplier` forced ×1.5 | source-verified |
| Missing / unqualified tractor | `IMPLEMENT_INCOMPATIBLE` with `enablingTool: 'configure_machine'`; bare tractor refused for `weed` | `machinery.ts#checkMachineConfigure`; `machine-capability.ts#machineCapabilityVerdict` lines 561–609 | source-verified |
| Missing / unqualified operator | `NO_OPERATOR` / `NOT_CERTIFIED` / `INSUFFICIENT_SKILL` / `OPERATOR_EXHAUSTED`; order stays paused for another hand | `scheduler/index.ts#operatorQualifiedForOperation`; `registry-work-order-activation.ts#activateOperationWorkOrder`; `scheduler/carry-over.ts#resumeConditionsMet` | source-verified |
| Dry tank | Fuel draw checked before wear; order pauses with `FUEL_RESERVE_LOW` refuel notice | `machinery.ts#fuelBurnAgainstReserve`, `#FUEL_RESERVE_LOW_ALERT_CODE`; `machinery-system.ts` lines 410–418, 668 | source-verified |
| Grounded machine | `machineGrounded` stops order and accrues no wear; activation verdict refuses bind | `machinery.ts#machineGrounded`; `machinery-system.ts` line 335; `machine-capability.ts` grounded checks | source-verified |
| Overdue service | `SERVICE_DUE` notice + Night auto-service or `MAINTENANCE_DEFERRED` if cash short, no partial posting | `machinery-system.ts#runScheduledMaintenance` lines 2694–2747 | source-verified |
| Cold start | `coldStartRiskPct` alert; un-lay-up / lay-up transitions are non-destructive | `machinery.ts#coldStartFailureRisk`; `machinery-system.ts#applyMachineColdExposure` | source-verified |
| Clean field / oversized weeds | `WEED_PRESSURE_BELOW_THRESHOLD` (`enablingTool: 'scout_field'`), `WEED_TOO_LARGE_FOR_MECHANICAL` | `tools/registry-work-order-activation.ts` lines 891–919 | source-verified |
| Rejected quote / sale | `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_CASH`, `AUCTION_RESERVE_NOT_MET` / `not_sold` — state unchanged | `machinery-repair.ts#repairToolEntries`; `machinery-auction.ts#auctionToolEntries` | source-verified |
| Duplicates / replay | `DUPLICATE_MACHINE`, `DUPLICATE_EQUIPMENT`, idempotent replay markers, `REPAIR_ALREADY_PENDING`, stable notice ids | `tools/registry/machinery.ts` lines 927–969; `ledger.ts#hasLedgerOnceKey`; `state/invariants-notice-dedup.ts` | source-verified |

## Complete trace

- **Public tool/action + exact schema.** All guards are reached via the same registered tools as their success paths (`create_work_order`, `activate_work_order`, `buy_machine`, `repair_machine`, `lay_up_machine`, `sell_machine`, auction tools). Rejection codes are registered in `tools/tool-codes.ts#TOOL_RESULT_CODES` (e.g., `HOE_NON_ROW_CROP` line 249, `WEED_PRESSURE_BELOW_THRESHOLD` line 472, `WEED_TOO_LARGE_FOR_MECHANICAL` line 473).
- **Registration/availability predicate.** Rejections happen inside handlers after the dispatcher validation chain; `invokeToolCore` applies `normalizeToolArgKeys` then `validateToolArgs` before `tool.invoke` (`runner/dispatcher.ts#invokeToolCore` lines 1361–1362).
- **Handler.** Every rejection returns the original `state` object (no partial mutation) with a specific code, reason and `enablingTool`. Idempotent replay returns the persisted machine/listing instead of re-posting.
- **Engine mutation.** None on rejection; guard successes mutate through the dedicated engine helpers above. No path mints cash, duplicates the asset, half-applies a pass, or strands a queued order — paused orders carry resume conditions and named enabling tools.
- **Scheduler/Night caller.** Paused/completed work orders are reconciled by `createSchedulerSystem` and Night carry-over (`AUTO_CANCEL_PAUSED_DAYS = 21`, `MACHINE_HOLD_DAYS = 5`); failures are shown through observation alerts.
- **Persisted state & invariants.** `assertStateInvariants(nextState)` runs post-invoke from `runner/dispatcher.ts` line 1620 and on every `runTick` (`engine/tick.ts`), plus summary-tier checks always. Structural checks are fail-fast `TypeError`s naming the owning subsystem (`invariants.md`).
- **Observation/alert.** `buildObservation` surfaces terminal/proposed/paused work-order alerts with enabling tools; the dispatcher reports `lockedUntilPhase` on 3-strike call locks; `paused_operator` breakdown alerts name both `repair_machine` and `activate_work_order`.
- **Ledger/NAV settlement.** Rejected calls post nothing; `postLedgerEntry` rejects unbalanced postings; once keys prevent double-charge across retry hooks (`ledger.ts#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`).
- **Exact source symbols.** `runner/dispatcher.ts#invokeToolCore`, `#invokeTool`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`, `#toolStatusForCode`; `tools/tool-codes.ts#TOOL_RESULT_CODES`, `#classifyToolError`; `state/invariants.ts#assertStateInvariants`; `scheduler/carry-over.ts#autoResumeDecision`, `#resumeConditionsMet`; `scheduler/index.ts#operatorQualifiedForOperation`.

## Findings for this stage

None. This is a source-level trace only; no guard was runtime-fired.

Back to [index](README.md).
