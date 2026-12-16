# Stage 7 - Profit

Verdict: **Not verifiable**. Evidence class: **source-verified arithmetic**; persona economics not established.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Every tax lever named by the persona is registered. |
| Reachable | pass | Filings and payments are reachable in the day-300 window. |
| Executed | pass | Ledger postings and Night penalties traced. |
| Effective | partial | The election is asset-class only; expense-vs-depreciate and asset cost are engine-derived (TAX-01). |
| Observable / recoverable | pass | Forms and `ignoredArgs` disclose what was not applied. |
| Settled / durable | pass | Tax, prepaid and penalty postings are once-keyed. |
| Repeatable / economical | **not established** | No fixed-seed lane compares an election-timed season against a naive one. |

## Reconciliation

- Tax due/refunds/penalties: ledger `taxes`, `prepaid_taxes`, cash.
- Property tax installments: obligations Night.
- Capital gains: land/machine/structure disposal markers.
- Prepaid assets, debt, terminal NAV: `computeNav` and balance sheet.

## Result

- Technical support: **partial**.
- Economic viability: **not established**; election timing can shift tax between years, but the benefit of doing so is unmeasured and the remaining caller-authority gap limits strategy space.
