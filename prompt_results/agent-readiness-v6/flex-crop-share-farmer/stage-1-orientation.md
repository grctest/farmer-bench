# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are structures, annual rent, installments, notice/renewal days, scheduled shares, auction windows and renegotiation requests visible before deadlines?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_lease_status` (`leasesToolEntries`), `get_land_auctions` (`landAuctionsToolEntries`), `get_observation`, `get_upcoming_obligations` |
| Engine reads | agreements, installment schedule (days 1/215), notice days (`lease-shared.ts#leaseNoticeRequiredDay`), pending share settlements (`lease-engine.ts#pendingLeaseSettlements`), renegotiation requests |
| Payable wall | `finance/obligations-night.ts#upcomingObligationItems` (lease_payment, crop_share kind)
| Observation | obligations/deadline alerts with enabling tools
| Ledger/NAV | read-only |
| Invariant | scheduled-item and finance invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.

## Note
The wall's per-item amounts are only as right as the scheduled item's `amountCents` (FL-5), and the status read does not show an installment that was never paid (FL-1).
