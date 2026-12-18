# Stage 6 — Payroll, morale and retention

**Gates assessed:** Executed, Effective, Settled/durable. **Result: Pass.** Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Foreman paid at hired wage band | `hire_worker` binds wage to `ROLE_WAGE_BAND.foreman = 'machinery'` band (`labour-management.ts:133-139`, `labor.ts:442-486`); `updateWorkerDay` accrues `payAccruedCents` (`labor.ts:178-199`) | source-verified |
| Payroll penalty + comp premium applied | `labour-management.ts#payrollPenaltyCents` :770-783 (compounding `(1+rate)^days-1`); `#workersCompPremiumCents` :786-791; quoted at Night `labor-system.ts:1102-1106,1126` | source-verified |
| Morale band and resignation risk live for foreman | `crew-morale.ts#moraleBand` :6-11, `#resignationRisk` :13-16; folded into `jobSatisfaction` `labor-management.ts:57-74` and Night morale update `labor-system.ts:783-803` | source-verified |
| Low morale/high resignation risk causes real quit | Night roll `labor-system.ts:881-910` sets `employed=false`, `resignedDay`, `WORKER_QUIT` notice; `workerAvailable` then gates the foreman out | source-verified |
| Wages post once, no duplication | Night `settleWorkerPay` draws accrual into `wagesPayableCents` (`labor-system.ts:959-967`); `tools/registry/labor-payroll.ts#pay_payroll` :16-223 is the sole cash debit and clears worker accrual :150-168 | source-verified |
| Withheld pay reconciles | `assertWithholdingReconciled` (`labor.ts:449-474`); `failedReviewWithholdingCents` :477-495; release only via `verifyTask` (`delegation.ts:406-412`) | source-verified |
| Comp claims post once | `labor-system.ts:1017-1063` posts each claim through `postLedgerEntry` with a per-worker-per-day notice id | source-verified |

## Complete trace

- **Public tool/action + schema:** `pay_payroll` (order 49.9, labor, M/A/E), `set_workers_comp` (49.95), `pay_bonus`, `pay_payroll` amount optional (schema gap F-M3).
- **Registration/availability:** `laborPayrollToolEntries` spread once (`tools/registry.ts:191`).
- **Handler:** `pay_payroll` validates bill and cash, posts wage + premium ledger entries, clears accrual, resets overdue/assessed markers when fully settled.
- **Engine mutation:** `state.labour.wagesPayableCents`, `workers[].payAccruedCents`, `withheldPayCents`, `extendedSystems.labourManagement`, ledger + cash.
- **Scheduler/Night caller:** `createLaborSystem` Night settlement (`labor-system.ts:682-1171`); finance owns the late-fee posting (notice-only at Night :1087-1101).
- **Persisted state/invariants:** payroll deadline fields preserved (`LabourState` `labor.ts:133-147`); `assertFinance` in `assertStateInvariants`.
- **Observation/alert:** `PAYROLL_NOW` notice (`labor-system.ts:1089-1101`), `get_worker_performance` reports `reviewWithheldCents` (`labor-performance.ts:142-145`), `get_worker_exposure`.
- **Ledger/NAV:** `postLedgerEntry` (`engine/ledger.ts`); `scoreFarmRun` includes `labour.wagesPayableCents` as a liability (`scoring.ts:1541-1583`).
- **Exact source symbols:** `settleWorkerPay`, `payrollPenaltyCents`, `workersCompPremiumCents`, `moraleBand`, `resignationRisk`, `jobSatisfaction`, `assertWithholdingReconciled`, `postLedgerEntry`, `laborPayrollToolEntries`.
- **Evidence class:** source-verified.

## Assessment

All gates pass. Wages are priced from catalog bands and settled once; penalty, premium, morale drift, quit and withholding are state mutations with reconcilable escrow. The only attached finding is the optional `amountCents` schema omission (F-M3), which prevents partial payment from a schema-conformant agent but does not mint or duplicate cash. No runtime profit claim.
