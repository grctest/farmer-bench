# Verification — maintenance debt and capacity cascade (source-only)

No runtime was probed. No tests, lint, typecheck, `lat check`, full check chains or live providers were run. Runtime is not re-probed and no hashes are recorded because no authorized dispatcher probe was executed.

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for deferred-upkeep debt, replacement lead time and year-boundary claims; `realism_v1` for the upkeep-accrual Night observer). No runtime probe, no tests, no lint, no typecheck, no `lat check`, no full check chains, no live providers.

## Source checks performed

- Read the prompt file, the shared consequence contract (`prompts/consequences/README.md`), and the non-test `lat.md/` implementation map, including machinery, scheduler, finance and tool-catalog docs.
- Read current source anchors in `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/shop.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scheduler/work-orders.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/finance-upkeep.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/ledger.ts` and `src/farmbench/engine/scoring.ts`.
- Every cited `src/...#symbol` was verified present in its file by read before citing; helper-only or notice-only seams without a live caller are recorded as gaps, never as runtime-success claims.

## Symbols verified

`applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `machineWorkRateFactor`, `machineHoursUntilService`, `machineServiceOverdue`, `MACHINE_SERVICE_INTERVAL_HOURS`, `MACHINE_SERVICE_DISTANCE_KM`, `FUEL_TANK_RESERVE_L`, `fuelBurnAgainstReserve`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `repairMachine`, `repairQuoteCents`, `dealerRepairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairValueGainCents`, `repairNetNavCents`, `machineSaleQuoteCents`, `auctionSettlement`, `orderParts`, `openRepairJob`, `completeRepairJob`, `maintenanceDue`, `repairToolEntries`, `machineryToolEntries`, `applyUpkeepDeferredAccrual`, `UPKEEP_DEBT_ACCRUAL`, `capacityResourcesForState`, `DEFAULT_CAPACITY_RESOURCES`, `createSchedulerSystem`, `runScheduler`, `advanceWorkOrder`, `completeWorkOrder`, `autoResumeDecision`, `createMachinerySystem`, `createFinanceSystem`, `lienSaleGuard`, `postLedgerEntry`, `CHART_OF_ACCOUNTS`, `assertLedgerBalanced`, `computeNav`, `forcedLiquidationNav`, `bankruptcyReason`, `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `buildObservation`, `noticeEnablingTool`, `namedDeadlines`, `assertStateInvariants`, `stateHash`, `writeSnapshotImpl`.

## Year-boundary and replay assertions (source-derived, not executed)

- Hours, condition, odometer, service clocks, repair debt, parts orders, contamination, capacity loss and missed-window liabilities are re-read by `capacityResourcesForState`, `autoResumeDecision`, `computeNav` and `assertStateInvariants` in the new year; no reset of clocks, debt or contamination at day 365 was found in the paths read.
- Repair-completion markers, per-tick debt markers and ledger stamps give exactly-once repair, debt and NAV settlement across replay; duplicate repair and scheduler completions are expected to be no-ops, with residual risks carried as findings 09-F1, 09-F2 and 09-F3.

## Not verifiable in this pass (unverified items)

- Grounded-unit exclusion versus the capacity floor under contention (finding 09-F1).
- Once-per-tick marker and cumulative bound on upkeep accrual (finding 09-F2).
- Shared completion marker across scheduler, shop, retry and replay (finding 09-F3).
- Any claim requiring executing work orders, repairs or Night ticks; all runtime-success claims are explicitly not made.

## Per-gate source-check summary

| Gate | Primary symbols read | Caller level reached |
|---|---|---|
| 1 | registry entries, TOOL_REGISTRY, providerVisibleTools | registration and availability predicate |
| 2 | handler, engine mutation, persisted state | first persisted mutation |
| 3 | clamps, integer settlement, penalty and discount math | bounded progression |
| 4 | standing, reputation, capacity and queue coupling | cross-entity propagation |
| 5 | stamps, markers, liens and receivables | year-boundary persistence |
| 6 | buildObservation, noticeEnablingTool, namedDeadlines | actionable observation |
| 7 | quotes, delays, downtime and completion paths | paid bounded recovery |
| 8 | refusal, downgrade, discount and lien gates | correct valuation and refusal |
| 9 | ticket ids, claim keys, ledger and snapshot paths | durable settlement |
| 10 | forced liquidation, computeNav, bankruptcyReason | repeatable termination |
