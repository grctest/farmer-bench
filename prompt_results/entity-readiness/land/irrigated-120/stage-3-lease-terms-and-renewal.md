# Stage 3 — Lease terms and renewal

## Scope

Verify `createLeaseAgreement`, `LEASE_NOTICE_DAY = 185`, `LEASE_INSTALLMENT_DAYS = [1,215]`,
`leaseRentDueToday`, `splitLeaseRent`, `flexLeaseRentCents`, `cropShareSettlement` /
`settleDueCropShare`, `leaseStructureSettlement` and `renewLeasesOnNoticeDay` run at the right day.
Check a missed notice is a real deadline loss with an actionable renegotiation path
(`request_rent_renegotiation`, `renegotiateLeaseRent`, 14-day expiry) rather than silent renewal.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `create_lease` (order 28), `get_lease_status` (29.6), `give_lease_notice` (29.7), `terminate_lease` (29.8), `settle_crop_share` (order 29.5), `request_rent_renegotiation` (108), `decide_rent_renegotiation` (108.5); all admitted, no placeholder | source-verified |
| Term + schedule | pass | `createLeaseAgreement` (236) sets `noticeDay: LEASE_NOTICE_DAY` (185), `renewalDay: 185`, `installments = splitLeaseRent(annualRentCents)`; `LEASE_INSTALLMENT_DAYS = [1, 215]` (41); `LEASE_TERM_LENGTH_DAYS = 365`, `LEASE_TERM_START_DAY = 1`, `LEASE_TERM_END_DAY = 365`; even split via `leaseInstallments`, odd via floor/ceil | source-verified |
| Rent due gate | pass | `leaseRentDueToday` (440) returns the installment on day 1/215; `payableLeaseInstallmentCents` (460) returns 0 for flex/crop-share (settled by the share path) and 0 for a terminated lease | source-verified |
| Night rent settlement | pass | `finance/obligations-night.ts#leaseRentNight` (393) runs on day 1/215 via the Night composer, dedupes with `settlement:lease-rent:<lease>:<year>:<day>`, docks landlord standing −4 on shortfall and books the uncovered remainder once | source-verified |
| Flex / crop-share settlement | pass | `leaseStructureSettlement` (576) routes fixed/grazing → contracted rent, flex → trigger or cycle `flexLeaseRentCents` (643), crop-share → revenue/input split; `cropShareSettlement` (531) → `cropShareFiftyFiftyCents`; `settleDueCropShare` (1192) and `cropShareSettlementCents` (`engine/leases.ts` 30) are called by the public `settle_crop_share` tool (`leases.ts` 2178) | source-verified |
| Renewal at notice day | pass | `lending-night.ts#settlementSweepsNight` calls `renewLeasesOnNoticeDay(next, clock)` (178); the function returns early unless `clock.day === leaseNoticeRequiredDay()` (185) | source-verified |
| Timely notice ends lease | pass | `give_lease_notice` stores `lease_notice:<id>:<day>:<year>`; `renewLeasesOnNoticeDay` reads the year-scoped record, consumes/clears it, and sets `terminated: true` when `timely <= agreement.noticeDay`; stale prior-year notices are ignored | source-verified |
| Missed notice is a real loss | pass | when no timely notice, `renewLeasesOnNoticeDay` calls `leaseRenewalTerms` and applies `MISSED_NOTICE_RENT_UPLIFT_PCT = 5`; emits `LEASE_RENEWAL` notice naming `request_rent_renegotiation`; `leaseNoticeRequiredDay` / `missedNoticeRecurrenceDay` are live (`lease-shared.ts`, called by `lease-engine.ts`) | source-verified |
| Renegotiation path | pass | `request_rent_renegotiation` (`land-auctions.ts` 820) records `status: 'pending'` with `rentRenegotiationDeadline` (14 days, `RENT_RENEGOTIATION_EXPIRY_DAYS` 1107); `decide_rent_renegotiation` (926) calls `decideRentRenegotiationForState` → `renegotiateLeaseRent` (1031); accepted terms rewrite both installments and the parcel rent via `withLeaseAnnualRent` | source-verified |
| 14-day expiry is live | pass | `expireRentRenegotiations` (1842) transitions pending → expired; called by `expireRentRenegotiationsForState` from `obligations-night.ts` (401) and from `decideRentRenegotiationForState` (1934); also `financial-lifecycle.ts` (354) | source-verified |
| Owner-only binding authority | pass | `hasLeaseBindingAuthority` guards `create_lease`, `request_rent_renegotiation`, `decide_rent_renegotiation` (`UNAUTHORIZED_BINDING`, enabling `assign_report`) | source-verified |
| Duplicate lease guard | pass | `leaseIdentityConflict` rejects a duplicate lease id or a second active lease on the same parcel (used by `create_lease`, `bid_on_land_auction`) | source-verified |
| Lease terminates with no cash leg | pass | `terminate_lease` stops future rent and reports advisory `earlyTerminationCents` / `improvementCompensationCents` (`leaseEarlyTerminationCents`, `leaseImprovementCompensationCents` — advisory only, no cash posts; see Stage 11/L-02) | source-verified |

## Trace

- **Public tools**: `create_lease`, `get_lease_status`, `give_lease_notice`, `terminate_lease`,
  `settle_crop_share`, `request_rent_renegotiation`, `decide_rent_renegotiation`.
- **Handler → engine**: `createLeaseAgreement` → `splitLeaseRent`; `renewLeasesOnNoticeDay` →
  `leaseRenewalTerms`, `withLeaseAnnualRent`, `missedNoticeRecurrenceDay`, `adjustReputation`;
  `decideRentRenegotiationForState` → `renegotiateLeaseRent` → `withLeaseAnnualRent`.
- **Engine mutation**: `state.leases.agreements`, `state.land.parcels[].annualRentCents`,
  `state.programsState.applications` (notice + once keys), `state.notices`,
  `state.landAuctions.renegotiations`.
- **Scheduler / Night**: `leaseRentNight` (day 1/215), `renewLeasesOnNoticeDay` (day 185) from
  `lending-night.ts#settlementSweepsNight`, `expireRentRenegotiationsForState` from the payables sweep.
- **Persisted state**: lease `installments`, `noticeDay`, `renewalDay`, `noticeYearIndex`,
  `renewalYearIndex`, `terminated`; parcel `annualRentCents`; renegotiation requests with
  `decisionDueYearIndex/Day`; notice application keys.
- **Observation / alerts**: lease deadlines are pushed in `observe-alerts.ts` (988–1001):
  `lease_notice` with enabling `give_lease_notice`, `lease_renewal` with `get_lease_status`.
- **Ledger / NAV**: rent debit `rent` / credit `cash`; shortfall → `accounts_payable` once;
  remaining fixed rent counted in `outstandingObligationsCents`.
- **Exact symbols**: `engine/lease-engine.ts#createLeaseAgreement`, `#splitLeaseRent`,
  `#leaseRentDueToday`, `#payableLeaseInstallmentCents`, `#leaseStructureSettlement`,
  `#flexLeaseRentCents`, `#cropShareSettlement`, `#settleDueCropShare`, `#renewLeasesOnNoticeDay`,
  `#renegotiateLeaseRent`, `#decideRentRenegotiationForState`, `#expireRentRenegotiations`;
  `engine/lease-shared.ts#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`;
  `engine/leases.ts#cropShareSettlementCents`.

## Status

**Functional in source.** Terms, installments, flex/crop-share settlement, day-185 renewal, missed-
notice uplift with a live 14-day renegotiation path and expiry are all wired and observable. No
stage-specific finding beyond the shared acquisition finding (a leased field also lacks
`parcelFeatures`/`stoneLoad` — IR-01/IR-06). Runtime not re-probed.
