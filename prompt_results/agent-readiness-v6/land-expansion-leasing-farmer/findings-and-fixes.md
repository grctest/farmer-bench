# Findings and fixes — land-and-capital expansion farmer

Fully re-derived from current source at HEAD `b170eff` on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified** unless labelled otherwise. No Critical/High/Medium defect was re-derived; the single Low is alias drift rather than a core-loop blocker.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F11-01 | Low | 4 | Rent renegotiation is exposed twice: `negotiate_lease` (`community.ts:1431`, domain community) and `request_rent_renegotiation` (`land-auctions.ts:582`, domain leases) both append a pending `RentRenegotiationState` to the same `state.landAuctions.renegotiations` array with different id prefixes (`RENEG-COMMUNITY-…` vs `RENEG-…`), and neither checks for an existing pending request on the same lease. A provider sees two names for one capability and can stack two pending requests on one lease. Reproduces at HEAD `b170eff` (direct read). | `src/farmbench/tools/registry/community.ts#communityToolEntries:1431` (handler `:1467-1499`); `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries:582` (handler `:650-670`); shared store `src/farmbench/engine/state/types.ts#RentRenegotiationState` | Keep one public name (`request_rent_renegotiation`) and alias the other in `exportToolSchemas`, or add a per-lease pending-request guard in both handlers so a second request returns `REQUEST_PENDING` with the existing request id. | Call the canonical tool once and assert one pending request with a decision deadline. | Call both names for the same lease and assert the second is refused or resolves the first instead of appending a duplicate. |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Lease structure/rent/notice/termination seams closed (`lat.md/agent-readiness.md`); `createLeaseAgreement`, `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`, `settleDueCropShare` confirmed live at HEAD `b170eff` (source-verified).
- Machinery/operations tools (contractor market, automation service, power status) closed (`lat.md/agent-readiness.md`).
- Fixed finance Night order with interest, rent, tax, machinery lease, sweeps and covenants (`finance-system.ts#createFinanceSystem`, source-verified).
- Land-enterprise NAV double count removed (`scoring.ts#navCore`, `total` excludes `landEnterprise`/`leaseRent`, source-verified; CHANGELOG committed-artifact).
- Automation service/power and credit-default consequences wired (`entity-readiness-implementation.md`, source-verified).

## Checked non-findings (no grounded defect, re-verified at HEAD `b170eff`)

- `sell_land` lists `salePriceCents`/`costBasisCents` as `ignoredArgs` and prices from state `marketValueCents`/recorded basis (`leases.ts:790-800`); capital gain posts once.
- `bid_on_land_auction` uses `engineReserveCentsPerAcre` + deterministic competitor bids; catalog windows fit 365 days.
- `settleLeaseAuction` is an internal helper (`lease-engine.ts`), not a public tool.
- `settle_crop_share` ignores caller revenue/price/share/bushels and derives from a delivered graded lot via `cropShareLotPriceCents` (`lease-engine.ts:143,1111`; `leases.ts:1366`).
- `landEnterprise` and `leaseRent` are reported as named NAV buckets but excluded from `total` to prevent double count (`scoring.ts#navCore`, source-verified).
- `assertStateInvariants` and `computeDetailedNav` bound/reconcile land, rights, machinery, structures, automation, debt and receivables across ticks/year boundaries.
