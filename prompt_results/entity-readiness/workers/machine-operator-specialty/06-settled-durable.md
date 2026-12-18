# Gate 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Balanced, once-only ledger postings | `ledger.ts#postLedgerEntry` rejects unbalanced entries, appends monotonic `POST-` id; `#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry` guards repair/spill/leak | source-verified |
| Wages accrue once to payable and debit once | `labor.ts#settleWorkerPay` (399) moves `payAccruedCents` to `wagesPayableCents`; `tools/registry/labor-payroll.ts#pay_payroll` (113/131) posts wages + comp premium once and draws down accrual | source-verified |
| **Night pay/fatigue double-application** | `labor-system.ts#dailyLaborCycle` (164) already adds `overtimePremiumCents` and capped fatigue to `worker`; `createLaborSystem` then calls `labor.ts#updateWorkerDay` with raw `hoursWorked` and `overtimeAllowed: true` (`labor-system.ts:771–782`), re-adding fatigue and full overtime pay | source-verified (MO-06) |
| Fuel/wear/contractor/harvest loss posted | `scheduler/index.ts#postWorkOrderCosts` (2127) posts fuel (`fuel`) + wear (`repairs`); `finance.ts#publishedCustomWorkOffers`/`resolvePublishedCustomWorkRates`; harvest loss persisted on lots in `crop-completion-harvest.ts` | source-verified |
| Machine/service/fuel state durable | `machinery.ts#applyMachineWear`, `#withRecomputedResale`, `FUEL_TANK_RESERVE_L`; `MACHINE_SERVICE_INTERVAL_HOURS` 100; persisted on `machine` records | source-verified |
| Year boundary and invariants | `runTick` (tick.ts:83) calls `assertSummaryInvariants` and `assertStateInvariants`; `state/invariants.ts#assertStateInvariants` (127) includes `assertStandingDutiesState`, `assertLedgerBalanced` | source-verified |
| Scoring reads ledger truth | `scoring.ts#scoreFarmRun` (1291) → `#computeNav`; contract/service/fuel/wage cash debits reduce NAV; `bankruptcyReason` authoritative | source-verified |

## Complete trace

- **Public tool/action + schema:** `pay_payroll`, `repair_machine`, `refuel`, work-order completion, `sell_*` lot outlets.
- **Registration / availability:** `labor-payrollToolEntries` (49.9) in `labor` domain; work-order completion handlers engine-side.
- **Handler:** `pay_payroll.invoke` posts balanced entries; `settleWorkerPay` called from the Night labour pass.
- **Engine mutation:** `wagesPayableCents`, `worker.payAccruedCents`/`fatigue`, `machine.engineHours`/`condition`/`fuelTankL`, `ledger.journal`, `inventory`.
- **Scheduler/Night caller:** `createLaborSystem` Night branch; `createMachinerySystem`; `createFinanceSystem` ordered passes.
- **Persisted state/invariants:** every tick and dispatcher commit re-runs the invariant hub; once-keys prevent double posting.
- **Observation/alert:** `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown`, `income` slice of `buildObservation`.
- **Ledger/NAV:** `scoreFarmRun` reads ledger balances; `assertLedgerBalanced` guards every state check.
- **Exact source symbols:** `postLedgerEntry`, `settleWorkerPay`, `pay_payroll`, `postWorkOrderCosts`, `scoreFarmRun`, `assertStateInvariants`, `runTick`.

## Assessment

**Partial.** Settlement and durability infrastructure is sound and once-keyed, and scoring consumes persisted balances. The Night `dailyLaborCycle`→`updateWorkerDay` composition (MO-06) doubles both fatigue gain and overtime pay for a worked day, so the settled wage figure and the operator's next-day availability are wrong in source. This is not a runtime-probed claim.
