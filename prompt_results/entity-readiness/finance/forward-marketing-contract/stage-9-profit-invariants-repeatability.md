# Stage 9 — Profit, invariants and repeatability (forward contract)

Verdict: **Partially functional** technically; **Not verifiable** economically. Evidence class: **source-verified**; runtime **not re-probed**.

| Gate | Evidence | Result |
|---|---|---|
| Post once | Delivery revenue via `sellSpotLot`; receivable paid once and zeroed; buyback payable posted and paid once | Pass |
| Balanced ledger | All postings via `postLedgerEntry` | Pass |
| NAV | `receivables` asset and `accounts_payable` obligation feed `computeNav` | Pass |
| Year boundary | Delivery/payment ordinals are absolute; contracts persist | Pass |
| Second cycle | New contracts can be signed each year; statuses are terminal per contract | Pass |
| Economics | Contract premium bps, shortfall penalty and basis bands are calibrated; no fixed-seed evidence | **Not verifiable** |

Trace: `postLedgerEntry`, `computeNav`, `settleDueForwardContracts`.

No profitability claim is made. FWD-A (orphan lien) is the main durability risk for the second cycle.
