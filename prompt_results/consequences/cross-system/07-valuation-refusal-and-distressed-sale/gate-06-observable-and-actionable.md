# Gate 06 — Observable and actionable

`buildObservation`, food-safety status, elevator matrix and alerts disclose cause, severity,
ids, deadline and enabling tool before the sale is lost.

- Observation is assembled by `buildObservation` (`observe.ts`) with named deadlines and
  enabling tools (`observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`).
- Storage grade risk is surfaced by `preSaleStorageRiskView` (`observability.ts:340`).
- Food-safety status tool exposes hold/withdrawal (`w3-read-tools.ts:463,477`).
- Elevator matrix and market path readouts use the same effective grade
  (`markets.ts:742`, `market-channels.ts:127-146`).
- Rejection codes are canonical domain codes (`tools/tool-codes.ts#DOMAIN_REJECTION_CODES`),
  not harness faults.

See F-01 for the mild unknown-grade default that can under-state a novel low grade in the
readout and in settlement alike.

Verdict: **pass** (source-verified observability).
