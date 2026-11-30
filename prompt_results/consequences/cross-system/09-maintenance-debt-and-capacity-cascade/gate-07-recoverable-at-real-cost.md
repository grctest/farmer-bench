# Gate 07 — Recoverable at real cost

Service, shop and dealer repair, parts ordering and replacement are reachable, bounded and charged once, and repair never erases wear history for free.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Service, shop or dealer repair, parts order, lay-up and replacement purchase | `src/farmbench/engine/machinery.ts#repairQuoteCents; src/farmbench/engine/machinery.ts#dealerRepairQuoteCents; src/farmbench/engine/machinery.ts#repairPartsDelayDays; src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Registration/availability predicate | TOOL_REGISTRY assembles repair, shop, machinery and scheduler entries; availableToolsForState filters by phase and fleet state | `src/farmbench/tools/registry.ts#TOOL_REGISTRY; src/farmbench/tools/registry.ts#availableToolsForState; src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | validateToolArgs plus normalizeToolArgKeys, then invokeTool dispatches to the domain handler | `src/farmbench/runner/tool-validation.ts#validateToolArgs; src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Wear, hazard, grounding, work-rate, fuel and debt mutations with published intervals and reserves | `src/farmbench/engine/machinery.ts#applyMachineWear; src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS; src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L; src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` |
| Scheduler/Night caller | The scheduler binds crew and slots; the Night accrual posts upkeep debt; carry-over resumes only when capacity truly frees | `src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState; src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual; src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Machine condition and hours, odometer, service clocks, repair jobs, parts orders, debt and capacity | `src/farmbench/engine/machinery.ts#machineHoursUntilService; src/farmbench/engine/machinery.ts#machineServiceOverdue; src/farmbench/engine/shop.ts#openRepairJob` |
| Observation/alert | Machinery, work-order and debt views disclose cause, ids, deadline and the enabling repair before the agronomic window closes | `src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/shop.ts#maintenanceDue; src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Recovery action | Service, repair, parts, lay-up and replacement are quoted from state with parts, labor, downtime and bounded gain | `src/farmbench/engine/machinery.ts#repairMachine; src/farmbench/engine/machinery.ts#repairValueGainCents; src/farmbench/engine/shop.ts#orderParts; src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal gate | Resale, auction, custom-hire, donation, collateral and forced-sale outlets consume the same condition and lien truth | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents; src/farmbench/engine/machinery.ts#auctionSettlement; src/farmbench/engine/lender.ts#lienSaleGuard` |
| Ledger/NAV settlement | Repair cash, accrued debt, lost revenue, liens and NAV post once; the ledger is balanced and the state hash is stable across replay | `src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/facade.ts#stateHash` |

Verdict: Partially functional

Evidence class: source-verified

## Caller-chain notes

- Wear, hazard, grounding and debt mutate persisted machine and work-order state; the scheduler binds only serviceable units to crew and slots.
- Repair quotes derive from state through `src/farmbench/engine/machinery.ts#repairQuoteCents` and `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`; caller-supplied condition or price cannot mint value.
- Completion and accrual post once through `src/farmbench/engine/ledger.ts#postLedgerEntry`; the state hash from `src/farmbench/engine/facade.ts#stateHash` stays stable across replay.

Evidence class: source-verified (appendix); no runtime probe.
