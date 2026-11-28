# Findings and fixes — land-and-capital expansion farmer

Fully re-derived from current source on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified** unless labelled otherwise. No Critical/High/Medium defect was re-derived; the single Low is alias drift rather than a core-loop blocker.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F11-01 | Low | 4 | Rent renegotiation is exposed twice: `negotiate_lease` (`community.ts:1431`, domain community) and `request_rent_renegotiation` (`land-auctions.ts:582`, domain leases) both append a pending `RentRenegotiationState` to the same `state.landAuctions.renegotiations` array with different id prefixes, so a provider sees two names for one capability and can stack two pending requests on one lease. | `src/farmbench/tools/registry/community.ts#communityToolEntries:1431`; `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries:582`; shared store `src/farmbench/engine/state/types.ts#RentRenegotiationState` | Keep one public name (`request_rent_renegotiation`) and alias the other in `exportToolSchemas`, or add a per-lease pending-request guard in both handlers so a second request returns `REQUEST_PENDING` with the existing request id. | Call the canonical tool once and assert one pending request with a decision deadline. | Call both names for the same lease and assert the second is refused or resolves the first instead of appending a duplicate. |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Lease structure/rent/notice/termination seams closed (`lat.md/agent-readiness.md`); `createLeaseAgreement`, `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`, `settleDueCropShare` confirmed live (source-verified).
- Machinery/operations tools (contractor market, automation service, power status) closed (`lat.md/agent-readiness.md`).
- Fixed finance Night order with interest, rent, tax, machinery lease, sweeps and covenants (`finance-system.ts#createFinanceSystem`, source-verified).
- Land-enterprise NAV double count removed (`CHANGELOG` / `landEnterpriseNavBucket` excluded from total, committed-artifact).
- Automation service/power and credit-default consequences recently wired (`entity-readiness-implementation.md`, source-verified).

## Checked non-findings (no grounded defect)

- `sell_land` passes `held.marketValueCents` from state and ignores caller `salePriceCents`/`costBasisCents` (`leases.ts:777-779,827`); capital gain net of recorded basis posts once.
- `bid_on_land_auction` ignores caller prices and uses `engineReserveCentsPerAcre` plus deterministic competitor bids; catalog windows fit 365 days.
- `settleLeaseAuction` is an internal helper (`lease-engine.ts:810`), not a public tool.
- `settle_crop_share` ignores caller revenue/price/share/bushels and derives from a delivered graded lot via `cropShareLotPriceCents`.
- `renegotiateLeaseRent` clamps a caller request to ±10% of the state/catalog fair rent.
- `landEnterpriseNavBucket` is excluded from the NAV asset total; no land-enterprise double count.
- `assertStateInvariants` and `computeDetailedNav` bound/reconcile land, rights, machinery, structures, automation, debt and receivables across ticks/year boundaries.
