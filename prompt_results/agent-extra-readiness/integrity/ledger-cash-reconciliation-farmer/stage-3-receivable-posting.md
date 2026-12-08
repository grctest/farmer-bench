# Stage 3 — Receivable posting

Does a deferred payment post a receivable without disturbing cash, then settle
it into cash at Night?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Deferred sale posts to receivables | Yes | `marketing-contracts.ts:1233` (`deferred_pay ? 'receivables' : 'cash'`), `1424-1432` |
| Negative revenue cannot hit receivables | Yes | `markets.ts:955` refuses `settlementAccount === 'receivables' && revenueCents < 0` |
| Receivable settles to cash | Yes | `marketing-contracts.ts:825-888` (debit cash, credit receivables; a buyer-default haircut is debited to marketing) |
| Night transfer posts receivables | Yes | `finance/transfers-night.ts:256` |
| Cash untouched at posting | Yes | posting only names `receivables` + income/equity legs; cash mirror unchanged |
| Receivables reconciled to contracts by hub | **No** | `assertLedger` `invariants.ts:1129-1167` checks cash and term loans only |

## Per-stage trace

- **Tool/schema:** `sign_marketing_contract` (`deferred_pay`).
- **Registration/availability:** market phase / contract tools.
- **Handler:** creates contract with `receivableCents`.
- **Engine mutation:** receivable leg posted; cash unchanged.
- **Scheduler/Night caller:** payment-day settlement `marketing-contracts.ts:825-888`.
- **Persisted state/invariants:** contract fields validated in `assertMarket`
  (`invariants.ts:1645-1662,1714-1724`); the ledger `receivables` balance is not
  compared to them.
- **Observation/alert:** contract readout exposes `receivableCents`
  (`tools/registry/quotes.ts:787`).
- **Ledger/NAV:** receivables is a NAV asset (`scoring.ts:605`).
- **Source symbol:** `src/farmbench/engine/marketing-contracts.ts:1233-1432`.
- **Evidence class:** source-verified.

## What works

Deferred pay posts a receivable without moving cash, and settlement at payment
day moves it into cash with a balanced entry.

## What is broken or missing

The hub does not assert that the `receivables` ledger balance equals the sum of
open contract `receivableCents` (F-LC-01). A mismatch would survive cash equality
because cash is untouched.

## How to fix

See F-LC-01 in `findings-and-fixes.md`.
