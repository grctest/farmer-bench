# Stage 4 — Deferred pay and term loans

Do these post through the ledger and remain reconciled until their Night settle
point?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Term loans reconciled to ledger | Yes | `invariants.ts:1158-1166` (`term_loan` balance equals sum of `finance.termLoans.balanceCents`) |
| Term loan fields validated | Yes | `assertFinance` `invariants.ts:1170-1186` |
| Deferred-pay contract terms validated | Yes | `assertMarket` `1645-1662` |
| Deferred-pay receivable in ledger | Yes | `marketing-contracts.ts:1233` |
| Receivable reconciled to contract | No | see F-LC-01 |
| Cash unaffected until payment | Yes | posting uses `receivables` leg |

## Per-stage trace

- **Tool/schema:** loan and contract tools.
- **Registration/availability:** finance/markets.
- **Handler:** posts proceeds and records loan/contract.
- **Engine mutation:** ledger + finance.
- **Scheduler/Night caller:** interest/principal and receivable settlement.
- **Persisted state/invariants:** term-loan equality is in the hub; receivable
  equality is not.
- **Observation/alert:** loan/contract readouts.
- **Ledger/NAV:** liabilities and receivables.
- **Source symbol:** `invariants.ts#assertLedger` `1158-1166`;
  `marketing-contracts.ts:1233`.
- **Evidence class:** source-verified.

## What works

Term loans are fully reconciled between ledger and finance. Deferred pay keeps
cash correct until settlement.

## What is broken or missing

Receivables are the one finance sub-ledger not reconciled by the hub (F-LC-01).

## How to fix

See F-LC-01.
