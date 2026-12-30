# Payroll, morale and retention.

## Scope

Verify wages are posted once through `postLedgerEntry`, that pay reconciles with hours and duty assignments, and that morale, reliability and retention respond to consistent work, fair pay and breakdown or safety incidents. Check that a morale or pay failure produces a visible consequence rather than a silent state field, and that firing or rehiring through `hireMarketCandidate`/`hireWorker` yields a coherent worker identity whose skill and history are not silently duplicated or reconstructed.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `tools/registry/labor-payroll.ts#pay_payroll`, `fire_worker`, `hire_worker` | source-verified | Pass |
| Reachable | `pay_payroll` reads `labor.wagesPayableCents` accrued at Night | source-verified | Pass |
| Executed | `labor-system.ts#createLaborSystem` settles `settleWorkerPay`, posts comp claims, ages penalty | source-verified | Pass |
| Effective | wages post once (`pay_payroll` clears payable); `jobSatisfaction`/`moraleBand` drive morale and quit risk | source-verified | Pass |
| Observable | `PAYROLL_NOW` notice, `get_worker_performance` | source-verified | Pass |
| Settled | `scoring.ts` includes `wagesPayableCents` and escrowed `withheldPayCents` in NAV obligations | source-verified | Pass |

## Trace

- Two-phase pay: Night accrues `wagesPayableCents` and quotes the penalty
  (`payrollPenaltyCents`), then the agent's single `pay_payroll` call posts the
  ledger debit and clears the payable (a second call cannot move cash again).
- Same-day payroll draws down each hand's `payAccruedCents`, so Night cannot
  double-pay.
- Quit risk: `rollWorkerQuit...`/`resignationRisk` uses morality/satisfaction.
- Hire/fire/rehire: `hireWorker` appends a fresh `WorkerState` with a new unique
  id; skill is not silently duplicated across records.
- **Gap (F-04):** the market candidate exposes no specialty and its wage ask is
  re-clamped to the role band, so the quoted ask can differ from the actual wage.

## Outcome

**Partial.** Payroll, withholding and NAV settlement are live; the hire-market
wage/specialty contract is incomplete.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: partial
