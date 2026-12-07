# Stage 4: Payment

`ecosystemCreditPaymentCents` must pay once per acre-year with no caller price and a ledger entry surviving a tick.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Settle tool | `settle_ecosystem_credits` (`*`) | `tools/registry/advanced-systems.ts:1787-1868` |
| Price | catalog `credit_price_cents` * persisted `creditsIssued` | `engine/ecosystem-markets.ts:761-769`; `tools/registry/advanced-systems.ts:1821-1824` |
| No caller price | handler reads only `recordId`; price never from args | `tools/registry/advanced-systems.ts:1796-1824` |
| Once guard | `record.status === 'verified'` and `note !== 'credits settled'`, then `note = 'credits settled'` | `tools/registry/advanced-systems.ts:1804-1809`, `1845` |
| Duplicate rejection | `ALREADY_SETTLED` | `tools/registry/advanced-systems.ts:1807-1809` |
| Ledger | cash debit / other_income credit | `tools/registry/advanced-systems.ts:1828-1844` |
| Cash reconcile | finance.cashCents from ledger | `tools/registry/advanced-systems.ts:1849-1852` |
| Persistence | record note survives in ecosystemMarkets.records | `tools/registry/advanced-systems.ts:1854-1861` |
| NAV bucket | verified unsettled credits valued for scoring | `engine/ecosystem-markets.ts:581-598`; `engine/scoring.ts:155`, `1135` |
| Settlement quote | fixed at verification from catalog price | `engine/ecosystem-markets.ts:486-490` |

## Trace
After verification issues one year of credits (`creditsIssued`), the agent calls `settle_ecosystem_credits`. The handler refuses unknown or unverified records, refuses an already-settled record via the note guard, prices the credits from the catalog program, and posts a cash/other-income ledger entry. The settled record stays in state with `note: 'credits settled'`, so NAV's `ecosystemCreditsSettled` check excludes it and cash includes it - no double count on a later tick.

The once guard is a free-form string note rather than a typed year key; the `settledYearIndex`/`settledDay` fields exist in the record type but are never written.

## Gate classification
- Exposed/Reachable/Executed: **pass**.
- Effective: **pass** (price is catalog-derived).
- Settled/durable: **pass** with a Low caveat on the string-note dedupe.
