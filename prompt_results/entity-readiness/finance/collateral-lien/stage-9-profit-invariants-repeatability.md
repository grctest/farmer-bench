# Stage 9 — Profit, invariants and repeatability (collateral/lien)

Verdict: **Partially functional** technically; **Not verifiable** economically. Evidence class: **source-verified**; runtime **not re-probed**.

| Gate | Evidence | Result |
|---|---|---|
| Post once | Payoff posts once; release record once | Pass |
| Balanced ledger | `postLedgerEntry` enforces debit/credit balance | Pass |
| NAV | Pledged inventory/equipment stays an asset; line debt a liability; no double count | Pass |
| Year boundary | Pledge/payoff/release markers persist; the covenant marker persists too (LIEN-B) | Partial |
| Second cycle | New collateral can be pledged after release; ids are collateral ids, not sequences | Pass |
| Economics | Advance rate and guarantee pricing are calibrated; no fixed-seed evidence | **Not verifiable** |

Trace: `postLedgerEntry`, `computeNav`, `assertSummaryInvariants`.

No profitability claim is made; the marker-lifetime defect is the durability risk.
