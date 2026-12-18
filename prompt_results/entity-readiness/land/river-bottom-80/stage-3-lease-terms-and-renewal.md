# Stage 3 — Lease terms and renewal (`river_bottom_80` rent auction / notice day)

**Stage verdict: Fully functional** (source-verified). Lease creation, the day-1/215 installments, flex/crop-share settlement, day-185 notice renewal and the 14-day renegotiation path all have live callers. `river_bottom_80` has a rent auction (`auction_river_bottom_rent`, days 250–265) that produces a fixed lease; the notice deadline falls on day 185 of the following term.

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `bid_on_land_auction` (rent branch) | order 107, `M/A/E`, required auction id + bid | Creates lease via `createLeaseAgreement`, adds leased parcel and field, records lot `won` | `land-auctions.ts:494–573` | source-verified |
| Exposed | `create_lease` / `give_lease_notice` / `request_rent_renegotiation` / `decide_rent_renegotiation` / `get_lease_status` / `terminate_lease` | leases domain; `create_lease` requires `parcelId`/`parcel_id`; notice/decide/renegotiation require `leaseId`/`lease_id` (`REQUIRED_TOOL_ARGS` 525, 540–542) | `leaseIdentityConflict` gate, two-installment split, notice stamps, pending renegotiation with deadline | `tools/registry/leases.ts#leasesToolEntries`; `registry.ts#REQUIRED_TOOL_ARGS` | source-verified |
| Reachable | timing constants | `LEASE_NOTICE_DAY = 185`, `LEASE_INSTALLMENT_DAYS = [1, 215]`, `LEASE_TERM_START_DAY=1`, `LEASE_TERM_END_DAY=365`, `LEASE_TERM_LENGTH_DAYS=365` | All within the 365-day horizon; `bid_on_land_auction` window days 250–265 is reachable | `engine/lease-shared.ts#LEASE_NOTICE_DAY` (12); `lease-engine.ts:38, 41, 346–352`; `auctions.json:41–50` | source-verified + committed-artifact |
| Executed | rent settlement | `leaseRentNight` on days 1 & 215; `payableLeaseInstallmentCents` excludes flex/crop-share | `finance-system.ts#createFinanceSystem` calls `leaseRentNight` (line 168); `obligations-night.ts#leaseRentNight` (393–401) calls `expireRentRenegotiationsForState`; shortfall posted once via `postUncoveredObligation` | `engine/finance/obligations-night.ts`, `engine/finance-system.ts` | source-verified |
| Executed | crop-share / flex settlement | `settleDueCropShare` + `renewLeasesOnNoticeDay` in `settlementSweepsNight` | Runs on Night; crop-share reservation released as it settles; flex falls back to agreed rent on bad evidence | `engine/finance/lending-night.ts:130–131`; `lease-engine.ts#settleDueCropShare` (1160+), `#renewLeasesOnNoticeDay` (1583+) | source-verified |
| Effective | renewal / missed notice | `renewLeasesOnNoticeDay` at day 185 uses `leaseRenewalTerms`, applies `MISSED_NOTICE_RENT_UPLIFT_PCT = 5` on a miss, clears stale notices, emits `LEASE_RENEWAL` notice naming `request_rent_renegotiation` | Persists renewed rent, `noticeYearIndex`/`renewalYearIndex`, parcel `annualRentCents` update | `lease-engine.ts:1583–1700` | source-verified |
| Effective | renegotiation | `request_rent_renegotiation` stores `status: 'pending'` with 14-day deadline (`RENT_RENEGOTIATION_EXPIRY_DAYS = 14`); `expireRentRenegotiationsForState` flips to `expired` on Night; decision path refuses expired | `renegotiateLeaseRent` called by `land-auctions.ts:727`; decision at `lease-engine.ts:1948` | `lease-engine.ts:999–1072, 1075–1079, 1810–1875, 1895+`; `land-auctions.ts:727` | source-verified |
| Observable | deadlines | Observation emits `lease_notice` (enabling `give_lease_notice`) and `lease_renewal` (enabling `get_lease_status`) deadlines at `lease.noticeDay`/`renewalDay` | `get_lease_status` publishes every pending flex/crop-share settlement via `pendingLeaseSettlements` | `engine/observe-alerts.ts:783–800`; `lease-engine.ts#pendingLeaseSettlements` (1445) | source-verified |
| Settled | rent ledger | Installment debits `rent`, credits `cash`; shortfall via `postUncoveredObligation` carries the installment day | No silent skip; both installments independent | `lease-engine.ts:421–451`, `obligations-night.ts#postUncoveredObligation` | source-verified |
| Invariant | lease identity | `leaseIdentityConflict` rejects duplicate id / second active lease on parcel/field; `nextLeaseSequenceId` uses highest persisted suffix | Prevents invariant-sweep brick and double-booked rent | `lease-engine.ts#leaseIdentityConflict` (186–216), `#nextLeaseSequenceId` (219–232) | source-verified |

## Complete trace

- **Schema/registry:** `bid_on_land_auction` rent branch creates a fixed lease; notice/decision/renegotiation tools are registered in `leases.ts` with named required-argument alternatives. All are provider-visible, M/A/E, no livestock prerequisite.
- **Handler → engine:** `createLeaseAgreement` computes annual rent from acres × per-acre bid, splits into two installments (`splitLeaseRent` delegates to `leaseInstallments` for even totals), and stamps `noticeDay`/`renewalDay = 185`. `leaseRentDueToday` returns the amount due on days 1 and 215; `payableLeaseInstallmentCents` suppresses rent only for flex/crop-share structures (which settle via the share path).
- **Night callers:** `leaseRentNight` pays installments and expires stale renegotiations; `settlementSweepsNight` calls `settleDueCropShare` and `renewLeasesOnNoticeDay`; the missed-notice rollover applies the published 5% uplift and names `request_rent_renegotiation` as the recovery tool. `expireRentRenegotiations` transitions `pending → expired` at the 14-day deadline (live via `financial-lifecycle.ts`/`obligations-night.ts`, contrary to the old "dead" caveat).
- **Observation/recovery:** observation surfaces both deadlines with enabling tools; a missed notice is a real term loss with an actionable renegotiation route, not silent renewal. Termination notices are term-scoped and cleared on renewal/termination so a stale notice cannot end a later term (`lease-engine.ts:1646–1648`).
- **Economics:** flex rent uses `flexLeaseRentCents` and `flexLeaseRentWithTriggerCents` from the published band; crop-share uses `cropShareFiftyFiftyCents`/`cropShareSettlementCents`; all are state-derived. `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` are confirmed advisory quote callers only (no settlement), matching the docs.

## Findings for this stage

None. Prior "dead helper" caveat is resolved: `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay`, `expireRentRenegotiationsForState`, `settleDueCropShare`, `renewLeasesOnNoticeDay`, `settleLeaseAuction`, `renegotiateLeaseRent` and `cropShareSettlementCents` all have live callers.
