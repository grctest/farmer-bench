# Stage 3 — Lease terms and renewal

**Verdict: Partially functional (source-verified).** Lease creation, installments, notice, renewal, missed-notice uplift, crop-share/flex settlement and renegotiation expiry are all live, but the public decision tool that completes a renegotiation is unreachable through its exported schema.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Agreement creation | `lease-engine.ts#createLeaseAgreement:236`, `LEASE_TERM_LENGTH_DAYS=365`, `LEASE_TERM_START_DAY=1`, `LEASE_TERM_END_DAY=365` | source-verified |
| Notice deadline 185 and installments [1,215] | `lease-shared.ts#LEASE_NOTICE_DAY:12`; `lease-engine.ts#LEASE_INSTALLMENT_DAYS:41` | source-verified |
| Rent split and due check | `lease-engine.ts#splitLeaseRent:325`, `#leaseRentDueToday:440` | source-verified |
| Flex/crop-share settlement | `lease-engine.ts#flexLeaseRentCents:643`, `#leaseStructureSettlement:576`, `#settleDueCropShare:1192`; `leases.ts#cropShareSettlementCents:30` used by `settle_crop_share` (`leases.ts:2178`) | source-verified |
| Day-185 renewal + missed-notice uplift | `lease-engine.ts#renewLeasesOnNoticeDay:1615-1735`; helpers `leaseNoticeRequiredDay:21`, `missedNoticeRecurrenceDay:26` | source-verified |
| Renewal executed on Night | `finance/lending-night.ts:177-178` (`settleDueCropShare`, `renewLeasesOnNoticeDay`) in `settlementSweepsNight` | source-verified |
| Rent renegotiation request records pending + 14-day deadline | `land-auctions.ts#request_rent_renegotiation:820-905`; `rentRenegotiationDeadline`; `expireRentRenegotiations` (`lease-engine.ts:1842`) called at `financial-lifecycle.ts:354` | source-verified |
| Renegotiation decision tool reachable | Handler reads `requestId`, `decision`, `managerId`; exported schema has only `action`,`verb`,`dry_run` and validation keys omit `decision`/`answer` | source-verified (defect) |
| Lease notice deadlines observable | `observe-alerts.ts:987-1010` pushes `lease_notice` (`give_lease_notice`) and `lease_renewal`; `get_lease_status` reports `noticeMissed` (`leases.ts:220-259`) | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `create_lease`, `get_lease_status`, `give_lease_notice`, `terminate_lease`, `settle_crop_share`, `request_rent_renegotiation`, `decide_rent_renegotiation`, `get_land_auctions`, `bid_on_land_auction` |
| Registration | leases domain; schemas generated closed; `give_lease_notice`/`request_rent_renegotiation` admit `leaseId` via required-arg groups; `decide_rent_renegotiation` exports 3 props only |
| Handler | `land-auctions.ts` (renegotiation), `leases.ts` (notice/status/settle), `lease-engine.ts` |
| Engine mutation | agreement terms/installments, `programsState.applications` notice keys, `landAuctions.renegotiations`, parcel `annualRentCents` |
| Night caller | `lending-night.ts#settlementSweepsNight`, `financial-lifecycle.ts` |
| Ledger/NAV | rent posting via Night obligations; late/missed notices raise rent (+5%), renewal notices posted |
| Findings | FH-03 (decision unreachable) |

## Notes

- `leaseEarlyTerminationCents` / `leaseImprovementCompensationCents` are advisory-only in `terminate_lease` (`leases.ts:2420-2440`), matching `lat.md`. `settleLeaseAuction` is live via `bid_on_land_auction` (`land-auctions.ts:497`).
- `expireRentRenegotiationsForState` is live via Night, and the decision path also expires on read (`lease-engine.ts:1951`).
