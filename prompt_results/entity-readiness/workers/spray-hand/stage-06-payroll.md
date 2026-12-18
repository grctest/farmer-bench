# Spray-hand stage 6 — Payroll, morale and retention

**Result: Pass.** Evidence: source-verified.

## Evidence matrix

| Requirement | Source | Class |
|---|---|---|
| Wages posted once through `postLedgerEntry` | `labor.ts#settleWorkerPay`, `labor-system.ts#createLaborSystem` accrual to `wagesPayableCents`; `tools/registry/labor-payroll.ts#laborPayrollToolEntries` single cash debit; `ledger.ts#postLedgerEntry` :150 | source-verified |
| Pay reconciles with hours and duties | `dutyHoursForWorkerOnDay` (`workforce.ts:948`) day-scoped once at Night (`labor-system.ts:667–681`); `operatorHoursWorkedOnDay` (`labor.ts:540`), `dailyLaborCycle` overtime premium | source-verified |
| Morale/reliability/retention respond to work, pay, safety | `jobSatisfaction`/`workerStress` (`labor-system.ts:783–803`), `crew-morale.ts#resignationRisk` = fatigue/100 + 0.25 late pay; duty misses dock reliability/morale (`workforce.ts:622–633, 798–811`) | source-verified |
| Morale/pay failure has visible consequence | lower `reliabilityScore` → higher `noShowProb` → missed duties → `DUTY_NO_SHOW` notices; late pay → resignation risk; `withheldPayCents` escrow on failed critical review | source-verified |
| Fire/rehire coherent identity | `labour-management.ts#hireWorker`/`#hireMarketCandidate`, `fire_worker` keeps final paycheck payable (CHANGELOG line 143); certs/skill live on worker id, seam preserves attempts | source-verified |

## Trace

Work-order/duty hours → Night labour pass (`updateWorkerDay`, `dailyLaborCycle`) → `wagesPayableCents` → `pay_payroll` single debit → `finance.cashCents` recomputed → NAV obligation in `scoring.ts#outstandingObligationsCents`. Wage withhold/release share one writer (`delegation.ts#verifyTask`). Note SPRAY-07b: spray duty hours do not enter this chain even though care duty hours do.
