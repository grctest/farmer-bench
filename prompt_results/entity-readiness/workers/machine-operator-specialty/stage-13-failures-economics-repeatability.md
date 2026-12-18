# Stage 13 — Failure modes, economics, invariants and repeatability

**Question:** Are the named failures real and consequential (unqualified operator, grounded/out-of-fuel machine, overdue service, mismatched header, out-of-window combine, capacity shortfall), do wages/fuel/service/contractor/harvest loss reconcile into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`, does a second cycle keep hours/condition/skill/certification durable, and do guard paths fail safely without minting crop work or erasing cost?

## Evidence matrix

| Failure / check | Evidence (file / symbol) | Class |
|---|---|---|
| Unqualified operator | `operatorQualifiedForOperation` refuses wrong specialty/skill; `runScheduler` pauses active order with `operator no longer qualified` (`~938–961`) | source-verified |
| Grounded / out-of-fuel machine | `machine-capability.ts` `MACHINE_OUT_OF_SERVICE`/`FUEL_EMPTY`; `machineWorkRateFactor` 0 below 40 | source-verified |
| Overdue service | `DUE_SERVICE` blocks bind/activation | source-verified |
| Mismatched header | `headerCoversCrop` gate + `headerMismatchOutcome` 18%/5% loss | source-verified |
| Out-of-window combine | `combineRotorLossPct`/`crackedGrainDockPct` persisted loss; `COMBINE_SETTINGS_OUT_OF_BOUNDS` at binding | source-verified |
| Capacity shortfall | queued + `CAPACITY_SHORTFALL` enabling `hire_contractor` (advisory, MO-02) | source-verified |
| Wages/fuel/service/contractor/loss → ledger | `settleWorkerPay`→`pay_payroll`; `postWorkOrderCosts`; `machineRepairQuote` posting; `hire-contractor`/`settleDueContractorBookings`; lot value write-down | source-verified |
| Scoring / invariants | `scoreFarmRun#computeNav`; `assertStateInvariants` after every tick/commit; `assertLedgerBalanced` | source-verified |
| Second-cycle durability | machine/worker/seam fields persisted; Night recovery and service resets via `shop.ts#completeRepairJob`; no specialty reset | source-verified |
| Guard paths fail safely | rejected activation returns unchanged state; paused orders keep no slot; no-show accrues no wages | source-verified |
| **Wage/fatigue double-count** | `dailyLaborCycle` + `updateWorkerDay` re-application corrupts the very totals this stage reconciles | source-verified (MO-06) |
| Fixed-seed 365-day terminal run | not executed — no dispatcher probe authorized, tests forbidden | not verified |

## Complete trace

- **Public tool/action + schema:** full M/A/E mutation surface plus clock tools; no single season tool.
- **Registration / availability:** as assembled by `TOOL_REGISTRY`/`availableToolsForState`.
- **Handler:** each tool returns replacement `FarmState`; `invokeToolCore` validates and commits.
- **Engine mutation:** all production, labor, machine, market and finance seams.
- **Scheduler/Night caller:** `runTick` with `CANONICAL_SYSTEM_ORDER` (scheduler → agronomy → livestock → … → machinery → labor → markets → finance → scoring → observation).
- **Persisted state/invariants:** `assertSummaryInvariants` every tick, full hub on Night/validation cadence, plus after each dispatcher commit.
- **Observation/alert:** `buildObservation` per round; terminal NAV through `scoreFarmRun`.
- **Ledger/NAV:** all money through `postLedgerEntry` with once-keys; `bankruptcyReason` authoritative.
- **Exact source symbols:** `runTick`, `assertStateInvariants`, `scoreFarmRun`, `postLedgerEntry`, `settleWorkerPay`, `postWorkOrderCosts`, `operatorQualifiedForOperation`, `machineCapabilityVerdict`, `workerSkillFactor`, `dailyLaborCycle`.

## Assessment

**Not verifiable** as a completed 365-day run (no runtime probe). Source-verified: all six named failures are real and consequential, guard paths fail safe, and cost/loss routes to the ledger and NAV. Technical support is partial because MO-06 distorts wage/fatigue totals. Economic viability is not established for any seed; the MO-06 defect must be fixed before any source-derived wage figure is trusted.
