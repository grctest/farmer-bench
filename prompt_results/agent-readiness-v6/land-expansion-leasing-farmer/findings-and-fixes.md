# Findings and fixes — land-and-capital expansion farmer

Severity-ranked, re-derived from current source. Regression scenarios are proposed, not executed; no runtime probe is claimed. No Critical, High or Medium defect was re-derived; the single Low is an alias-drift finding rather than a core-loop blocker.

| ID | Sev | Stage | Grounded finding (source-verified) | Exact current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F11-01 | Low | 4 | Rent renegotiation is exposed twice: `negotiate_lease` (`community.ts`, domain community) and `request_rent_renegotiation` (`land-auctions.ts`, domain leases) both append a pending `RentRenegotiationState` to the same `state.landAuctions.renegotiations` array with different id prefixes, so a provider sees two names for one capability and can stack two pending requests on one lease. | `src/farmbench/tools/registry/community.ts#negotiate_lease` (~1429); `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation` (~587); shared store `src/farmbench/engine/state/types.ts#RentRenegotiationState` | Keep one public name (`request_rent_renegotiation`) and alias the other in `exportToolSchemas`, or add a per-lease pending-request guard in both handlers so a second request returns `REQUEST_PENDING` with the existing request id. | Call the canonical tool once and assert one pending request with a decision deadline. | Call both names for the same lease and assert the second is refused or resolves the first instead of appending a duplicate. |

## Checked non-findings (no grounded defect)

- `parcelSaleQuoteCents` accepts `marketValueCents`, but `sell_land` passes `held.marketValueCents` from state and ignores caller `salePriceCents`/`costBasisCents`.
- `bid_on_land_auction` ignores caller prices and uses `engineReserveCentsPerAcre` plus deterministic competitor bids; catalog windows are within 365 days.
- `settleLeaseAuction` is an internal helper, not a public tool.
- `settle_crop_share` ignores caller revenue/price/share/bushels and derives from a delivered graded lot and `cropShareLotPriceCents`.
- `renegotiateLeaseRent` clamps a caller request to ±10% of the state/catalog fair rent.
- `landEnterpriseNavBucket` is excluded from the NAV asset total, so no land-enterprise double count is present.
- Night order in `createFinanceSystem` is fixed and includes interest, rent, tax, machinery lease, sweeps and covenants.
