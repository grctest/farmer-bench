# Stage 9 — Profit, invariants and repeatability (futures)

Verdict: **Partially functional** technically; **Not verifiable** economically. Evidence class: **source-verified**; runtime **not re-probed**.

| Gate | Evidence | Result |
|---|---|---|
| Post once | Margin at open, settlement at close/liquidation, fees keyed once | Pass |
| Balanced ledger | `futuresSettlementEntries` balances in profit and loss cases; `postLedgerEntry` enforces it | Pass |
| NAV | `margin` asset bucket; unpaid loss in `accounts_payable` obligations | Pass |
| Year boundary | Expiry ordinals are absolute; margin-call deadline is not (FUT-C) | Partial |
| Second cycle | New futures can be opened after close, but id reuse (FUT-A) can corrupt the second cycle | Partial |
| Economics | No fixed-seed 365-day evidence | **Not verifiable** |

Trace: `postLedgerEntry`, `computeNav`, `nightlyPositionMarks`, `futuresQuoteCents`.

No profitability claim is made; a source-only audit cannot establish that the 365-day run succeeds.
