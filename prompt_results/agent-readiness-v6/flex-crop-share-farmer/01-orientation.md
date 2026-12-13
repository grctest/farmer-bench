# Stage 1 - Orientation

Source-only: no seed, no probe; runtime **not re-probed**. Claims **source-verified**.

Tools: `get_lease_status` (leases domain, phase `*`, order 29.6), `get_land_auctions` (leases, order 108?), `get_observation`, `get_upcoming_obligations`.

| Needed before deadlines | Source | Visible? |
| --- | --- | --- |
| Structures/terms per agreement | `get_lease_status` spreads each `LeaseAgreement` and reports `structure: agreement.structure ?? 'fixed'` | Yes (`fixed`, `flex`, `crop_share`, `grazing`) |
| Annual rent and installments | `annualRentCents`, `installments` | Yes |
| Notice/renewal days | `noticeDay`, `renewalDay`, `noticeFiledDay`, `noticeFiledYearIndex`, `leaseNoticeStatus` | Yes |
| Scheduled shares | `settlements: pendingLeaseSettlements(state, leaseId)` (scheduled id, structure, due day, quantity, reserved lot, quoted landlord cents) | Yes |
| Auction windows | `get_land_auctions` from `landAuctionsToolEntries` (`auctionWindowCode`) | Yes |
| Renegotiation requests | `state.landAuctions.renegotiations` is not projected by `get_lease_status`; the request tool returns the pending request, and `get_land_auctions` exposes auction lots only | **Partial** - no consolidated pending-request list |
| Next rent due date | `upcomingRent` rows with `unpaid` only for `day >= clock.day` | Yes, but past installments are silently not unpaid (FL-1) |

Evidence matrix: Exposed pass (single entries), Reachable pass (leases domain always active; no availability predicate found on the leases group), Executed pass (pure read), Effective pass, Observable partial (renegotiations not listed), Settled n/a, Repeatable pass.

Stage verdict: **partially functional** - the readout covers terms, notices, shares and windows, but pending renegotiation requests and missed installments are not disclosed.
