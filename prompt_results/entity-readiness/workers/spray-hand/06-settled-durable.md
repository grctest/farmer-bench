# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Wages once | `settleWorkerPay` + single `pay_payroll` (`labor.ts:391-433`) | source-verified |
| Chemical cost settled at intervention | spray settlement consumes product inventory (`scheduler/index.ts` work-order costs) | source-verified |
| Durable cert state | certifications on `WorkerState` persist | source-verified |

## Trace

- Tool: `pay_payroll`, spray order
- Ledger: `postLedgerEntry`
- Symbols: `settleWorkerPay`
- Class: source-verified

## Assessment

Pass.
