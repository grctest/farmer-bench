# Stage 9 — Profit, invariants and repeatability (crop insurance)

Verdict: **Partially functional** technically; **Not verifiable** economically. Evidence class: **source-verified**; runtime **not re-probed**.

| Gate | Evidence | Result |
|---|---|---|
| Post once | Premium once per year (`premiumBilledYearIndex`), indemnity once (`settledYear`), prevented planting by dedupe key | Pass |
| Balanced ledger | `postLedgerEntry` rejects unbalanced entries; premium/indemnity/fine all balanced | Pass |
| Year boundary | Policies persist; cancellation is non-refundable; a settled year is skipped | Pass |
| Second season | `action=renew` restores coverage only through sales-closing and starts on the renewal day | Structurally supported |
| Economics | Premium, subsidy, APH and indemnity are all calibrated, but no fixed-seed evidence exists | **Not verifiable** |

Trace: `postLedgerEntry`; `insuranceSettlementNight`; `settledYear`/`premiumBilledYearIndex` markers.

No profitability claim is made. Source arithmetic cannot prove a 365-day run without harness faults.
