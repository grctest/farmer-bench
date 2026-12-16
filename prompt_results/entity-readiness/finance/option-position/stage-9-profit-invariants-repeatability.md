# Stage 9 — Profit, invariants and repeatability (option)

Verdict: **Partially functional** technically; **Not verifiable** economically. Evidence class: **source-verified**; runtime **not re-probed**.

| Gate | Evidence | Result |
|---|---|---|
| Post once | Premium at open, margin at open, incremental settlement at expiry/exercise, margin release once | Pass |
| Balanced ledger | All option postings go through `postLedgerEntry` | Pass |
| NAV | `margin` bucket counted; realized P&L in `marketing` | Pass |
| Year boundary | Expiry may roll into the next year (`optionContractExpirySeries`); positions persist by id | Structurally supported |
| Second cycle | New position ids from a high-water sequence; settled positions retained | Structurally supported |
| Economics | Premium/time-decay model is calibrated, but no fixed-seed run evidence | **Not verifiable** |

Trace: `postLedgerEntry`, `computeNav`, `optionContractExpirySeries`, `nextOptionPositionSequence`.

No profitability claim is made; a source-only audit cannot prove a 365-day run.
