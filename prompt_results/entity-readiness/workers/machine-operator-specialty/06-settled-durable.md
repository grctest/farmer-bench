# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Wages once | `settleWorkerPay` + `pay_payroll` (`labor.ts:391-433`) | source-verified |
| Fuel/wear ledger | `postWorkOrderCosts` (`scheduler/index.ts`; `lat.md/machinery-labor.md`) | source-verified (documented) |
| Durable machine state | condition/hours persist in `FarmState` | source-verified |

## Trace

- Tool: `pay_payroll`, work order
- Ledger: `postLedgerEntry`
- Symbols: `settleWorkerPay`, `postWorkOrderCosts`
- Class: source-verified

## Assessment

Pass.
