# Stage 1 — Orientation

Question: do observation tools expose ledger balances and `finance.cashCents` before any posting?

## What works

- `src/farmbench/engine/observe.ts#buildObservation` publishes cash in the finance/readiness slices (cash strip, runway), and finance tools publish the balance sheet, cash-flow statement and obligations (source-verified).
- `src/farmbench/engine/financial-report.ts#buildBalanceSheetReport` and `#buildCashFlowReport` derive from the same journal that `accountBalanceCents` reads.

## What is broken or missing

- There is no single "ledger cash vs finance cash" readout in the observation; the agent sees cash but not the reconciliation (it is guaranteed by the hub instead). Minor.

## Evidence

- Source-verified: `observe.ts#buildObservation`; `financial-report.ts`.
