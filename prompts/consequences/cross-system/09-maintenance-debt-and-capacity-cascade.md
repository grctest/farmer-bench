# Consequence audit — maintenance debt and capacity cascade

Audit how deferred upkeep becomes breakdown, missed windows, lost enterprise capacity and revenue loss. Start with current source and catalog truth, not historical findings or plan-prompt prose. The chain under test runs from an overdue service or skipped repair through a degraded machine, a queue stall, a shared crew/machine capacity loss, a replacement decision and debt that carries into the next season.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current equipment catalog, machinery, shop, scheduler and finance engines before consulting `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented maintenance consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for deferred-upkeep debt, replacement lead time and year-boundary claims, and `realism_v1` for the upkeep-accrual Night observer.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after condition/hours/debt/capacity/NAV state, ledger effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and maintenance-surface coverage matrix

Coverage is by debt source and capacity path, not by one machine id. Record catalog `equipmentId`, instance `machineId`, repair-job id, quote, part order and work-order id for each chain.

| Surface / authority | Required coverage | Debt or failure signal | Capacity and settlement focus |
|---|---|---|---|
| Wear and service `src/farmbench/engine/machinery.ts#applyMachineWear` | Engine hours, odometer, service interval, fuel reserve | `#machineHoursUntilService`, `#machineServiceOverdue`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM` | Wear persists through year rollover and lowers resale/collateral value |
| Breakdown and gating `src/farmbench/engine/machinery.ts#breakdownHazard` | Condition, neglect, cold start, out-of-service | `#rollBreakdown`, `#machineGrounded`, `#machineWorkRateFactor`, `#coldStartFailureRisk`, `#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve` | Broken power unit or implement pauses the same order and removes a real slot |
| Repair / parts `src/farmbench/engine/machinery.ts#repairMachine` | Dealer vs shop quote, parts, bay, downtime | `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `#maintenanceDue` | Bounded condition gain, once-only charge, residual damage and history |
| Tool reachability `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | Public repair, shop and maintenance actions | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` | No configuration-only helper counts as an implemented recovery |
| Deferred-upkeep accrual `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` | realism_v1 Night accrual, debt points, marker | `UPKEEP_DEBT_ACCRUAL`, `src/farmbench/engine/finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`, `src/farmbench/engine/ledger.ts#postLedgerEntry` | Once-per-tick debit to `repairs` capped at 53 weeks/year, no unbounded debt, survives rollover |
| Scheduler and capacity `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | Crew, machine slots, serviceable delivered fleet, trucks | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `#runScheduler`, `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder` | `DEFAULT_CAPACITY_RESOURCES` is a floor, never a phantom slot |
| Resume and carryover `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | Paused orders, resume conditions, night automation | `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`, `src/farmbench/engine/observe.ts#buildObservation` | A repair that does not bind capacity leaves the order paused; cancel parity yields one terminal kind |
| Replacement / value `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` | Resale, auction, collateral, replacement lead time | `#auctionSettlement`, `#repairValueGainCents`, `#repairNetNavCents`, `src/farmbench/engine/lender.ts#lienSaleGuard` | Repair vs replace decided on state-derived value, not caller label |
| Settlement `src/farmbench/engine/scoring.ts#computeNav` | Cash, repair expense, debt, NAV | `#forcedLiquidationNav`, `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/facade.ts#stateHash` | Debt and lost capacity post once and survive replay |

Do not mark any row complete until breakdown, capacity loss, paid recovery, replacement decision and debt persistence have an explicit verdict.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Registration and reachability: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/dispatcher.ts#invokeTool`; machine tools in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`.
- Wear and failure: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#rollBreakdown`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`.
- Repair and shop: `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairValueGainCents`, `#repairNetNavCents`, `#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `#maintenanceDue`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`.
- Capacity and scheduling: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `#DEFAULT_CAPACITY_RESOURCES`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `#runScheduler`; `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#cancelParityKindForOrder`.
- Debt and settlement: `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`, `#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`; `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#CHART_OF_ACCOUNTS`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#bankruptcyReason`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`.
- Hardened gates (verify each caller): `src/farmbench/engine/finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`, `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`, `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`, `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record machine ids, condition, engine hours, odometer, last service, calibration, fuel, queued work, crew/machine capacity, repair debt and opening NAV.
2. **Trigger** — name the public deferred service, skipped repair, overload, contamination, winter exposure or parts delay and the tool/action that can reach it.
3. **Immediate effect** — identify the first persisted condition, hour, debt, fuel, out-of-service or work-order mutation.
4. **Delayed degradation** — derive wear, breakdown hazard, cold-exposure loss, debt accrual, parts delay and downtime under published clamps with integer settlement.
5. **Spread** — trace the real coupling to the paired machine, queued orders, fields, crops, crew, contractor pool, fuel stock, shared slots and revenue of other enterprises.
6. **Persistence** — prove what survives the next tick, phase and crop-year rollover, including hours, condition, service debt, repair jobs, contamination and missed-window effects.
7. **Observation** — identify the first status/alert that discloses cause, severity, affected ids, deadline and enabling repair action before the window is lost.
8. **Recovery** — identify the reachable paid action (service, shop/dealer repair, parts order, replacement, contractor hire), its quote, parts/labor/downtime, bounded condition gain and residual damage; prove once-only charge.
9. **Value and refusal** — trace `repairQuoteCents`/`repairNetNavCents`, `machineSaleQuoteCents`/`auctionSettlement` and collateral `lienSaleGuard` from the same persisted condition; no caller price or free restore.
10. **Settlement** — reconcile repair cash, accrued debt, lost revenue, liens and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try work-order cancellation, ownership transfer, caller condition/price, year rollover, second repair claim, lay-up or collateral release to erase the debt.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for maintenance debt and capacity |
|---|---|
| 1. Triggerable and reachable | A public tool, work order, Night accrual or persisted-state path reaches each deferral, breakdown and parts delay; helper-only cases do not count. |
| 2. Immediate and stateful | First effect changes persisted condition, hours, debt, fuel, out-of-service or work-order state. |
| 3. Progressive and bounded | Wear, hazard, exposure loss and debt grow under clamps with integer cents and no instant reset. |
| 4. Propagating | A failure reaches the paired machine, queued work, fields, crops, crew, contractors, fuel and shared capacity via real callers. |
| 5. Persistent | Hours, condition, debt, repair jobs, contamination and capacity loss survive documented ticks, phases and crop years. |
| 6. Observable and actionable | `buildObservation`, machinery status, work-order and debt alerts disclose cause, ids, deadline and enabling repair before loss. |
| 7. Recoverable at real cost | Service, repair, parts and replacement are reachable, bounded and charged once; repair does not erase wear history or restore full value free. |
| 8. Valued and refused correctly | Repair/resale/auction/collateral consume the same condition and history; caller price or condition cannot mint value. |
| 9. Settled and durable | Repair cash, accrued debt, liens and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season reaches terminal state without harness faults; support-cost evidence is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Failure, cascade and year-boundary matrix

### Mandatory cascade cases

| Failure class | Required attempt |
|---|---|
| Deferred service | Skip service past `MACHINE_SERVICE_INTERVAL_HOURS`/`MACHINE_SERVICE_DISTANCE_KM`; verify hazard, wear and resale consequences. |
| Breakdown | Force condition/hour/neglect/cold-start hazard; verify order pause, both units gated and no phantom slot. |
| Parts delay / downtime | Open a shop repair with missing parts; verify `repairPartsDelayDays` and `repairDowntimeDays` consume real calendar time. |
| Shared-capacity loss | Down one machine or truck and verify `capacityResourcesForState` drops a real slot and starves other enterprises. |
| Missed window | Let a paused order miss its agronomic window; verify residual field/crop loss survives after repair. |
| Replacement decision | Compare repair vs replacement using `repairNetNavCents` and `machineSaleQuoteCents`; no caller-supplied value. |
| Debt accrual | Under realism_v1, skip upkeep and verify `applyUpkeepDeferredAccrual` posts once with a sane bound and no unbounded integer. |
| Duplicate repair / replay | Complete a repair twice under dual hooks and replay; no double charge, double heal or stale debt. |

### Delayed degradation, spread and snowballing

Prove or refute: skipped service raises breakdown hazard and fuel burn; one broken machine pauses the order, removes a slot and pushes work to a contractor or second unit, which then wears faster; a parts delay turns a repairable fault into a missed planting/harvest window and a persistent field loss; deferred-upkeep debt accrues each Night and survives to the next year; a repaired machine retains residual condition loss and sells below a never-neglected comparator. Report advisory-only projections with no posting caller as gaps.

### Year-boundary checks

At day 365/year rollover, verify no reset of condition, hours, odometer, service clocks, repair debt, parts orders, contamination, capacity loss or missed-window liabilities. Confirm `capacityResourcesForState`, `autoResumeDecision`, `computeNav` and `assertStateInvariants` read the same persisted facts in the new year.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for dry fuel, low reserve, overdue service, grounded machine, breakdown pause, storm/cold exposure, repair quote and debt accrual; record `enablingTool` and whether it resolves.
- Compare `schedule_maintenance`, `calibrate_equipment`, `repair_machine`, shop parts, dealer repair, lay-up and replacement purchase. Reconcile cash, parts, labour, owner hours, downtime and bounded condition gain.
- Trace `repairQuoteCents`/`repairValueGainCents`/`repairNetNavCents` → `repairMachine` → `postLedgerEntry` → `computeNav`, and `machineSaleQuoteCents` → `auctionSettlement` → sale/collateral with `lienSaleGuard`.
- Attempt to erase debt by repair to 100, sale, ownership transfer, work-order cancellation, year rollover, caller-supplied condition/price or a second repair claim. Verify `cancelParityKindForOrder` yields one terminal cancel kind and `callerAttestationIgnoredArgs` discards caller condition/price; none may mint value, double-charge or leave stale references.
- Attempt to launder a broken machine or degraded capacity through custom hire, donation, collateral or forced sale; verify `isCustomWorkSettled`/`customWorkCompletionKey` gate custom income and every outlet consumes the same condition and lien truth.
- Verify duplicate scheduler completion, shop completion, reflection retry and replay cannot double-post repair cash, debt, wear, capacity or NAV; upkeep accrual respects `UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Skip service and run repeated overload/wet work | Wear, hazard, fuel and debt progress and remain observable; no free reset. |
| N2 | Force breakdown during an active order | Order pauses, both units gated, alert names repair, downtime/parts/cash post once. |
| N3 | Open a repair with missing parts through a delay | `repairPartsDelayDays`/downtime consume real time and capacity stays lost. |
| N4 | Down one machine in a two-enterprise season | `capacityResourcesForState` drops a real slot and downstream revenue falls. |
| N5 | Leave a machine unstored through freezing weather | Cold/exposure damage and missed capacity persist versus a laid-up comparator. |
| N6 | Carry hours, debt and capacity loss across rollover | No silent healing or phantom next-season slot. |
| N7 | Repair, resell or pledge the machine | Sale/collateral reflects residual condition/history without NAV compounding. |
| N8 | Cancel a paused order twice and replay a custom-work posting | `cancelParityKindForOrder` yields one terminal kind and `isCustomWorkSettled` blocks the replay; upkeep accrual stays under its yearly cap. |
| P1 | Service and calibrate before the window | Higher work rate/quality and lower wear/fuel with real paid upkeep. |
| P2 | Repair with stocked parts and resume the order | Bounded paid recovery restores capacity once and preserves residual damage. |
| P3 | Replace rather than repair using state-derived value | Net NAV decision is honest and old asset history is not erased. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit maintenance debt and capacity cascades only; crop, finance and weather systems are coupling paths, not the subject of this prompt.
- Do not invent service intervals, parts delays, cleanup actions, replacement prices or capacity slots. Dynamic purchased ids come from state.
- Distinguish catalog `equipmentId` from instance `machineId`, service debt from term debt, and advisory projection from posted loss.
- Do not count helpers/notices/capabilities as live without callers, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/09-maintenance-debt-and-capacity-cascade/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale.
