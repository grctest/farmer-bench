# Stage 4 — Leasing

**Verdict: Partially functional.**

Lease creation, identity gates, structures, status, notice, termination,
crop-share settlement and the Night rent pass all exist and are wired. The
defect is in the obligation loop: rent is charged only on the exact installment
days and only while the agreement is un-terminated, so a lease created after
day 1, noticed on day 1, terminated at any time, or written as flex/crop-share
can use the leased field while paying little or no rent (LAND-01). Termination
and renewal also never release the leased parcel, field or pasture assignment
(LAND-02), and the renegotiation path is self-approved and registered twice
(LAND-06, LAND-07).

## Evidence matrix

| Public tool / action | Registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `create_lease` (`action: create`) | `src/farmbench/tools/registry/leases.ts` order 28, domain `leases`, phase `M/A/E` | phase + agent-admitted | `leasesToolEntries`; `hasLeaseBindingAuthority`, `catalogLeaseRentPerAcreCents`, `leaseIdentityConflict`, `nextLeaseSequenceId`, `createLeaseAgreement` | appends a `LeaseAgreement`, a leased `LandParcelState`, and a new whole-field `FieldState` | `leaseRentNight` (days 1/215); `renewLeasesOnNoticeDay` (day 185) | unique lease id; at most one active lease per parcel (invariant hub); installments must be positive (`assertLeaseRentObligations`) | returns lease, field id, rent; caller `annualRentCentsPerAcre` echoed as ignored | no posting at creation | source-verified |
| `lease_pasture` (`action: lease_pasture`) | same file order 29.3 | phase | `leasesToolEntries`; `grazingLeaseCents`, `clampLeaseRentPerAcreCents`, `clampAnimalUnitMonths`, `validatePastureAssignment` | appends a `grazing` agreement; binds or materializes a field and sets `pastureAcres`/`forageKgHa` | same rent pass | pasture field unique among active leases | returns lease and pasture acres | no posting at creation | source-verified |
| `get_lease_status` (`action: get_lease_status`) | same file order 29.6 | phase `*` | `leasesToolEntries`; `pendingLeaseSettlements`, `leaseNoticeStatus` | none | none | reads agreements and scheduled settlements | notice/renewal days, `noticeMissed`, upcoming rent, pending settlements | no posting | source-verified |
| `settle_crop_share` (`action: settle_crop_share`) | same file order 29.5 | phase | `leasesToolEntries`; `cropShareReservedQuantity`, `cropShareLotPriceCents`, `cropShareSettlementCents`, `leaseStructureSettlement` | schedules a `crop_share_settlement` item and persists its inputs under `programsState.funds` | `settleDueCropShare` in `settlementSweepsNight` | caller structure/revenue/trigger/bonus/share/price args ignored; lot must be delivered, graded, positive and unreserved | returns scheduled id and quoted landlord/tenant cents | Night posts rent/sale split | source-verified |
| `give_lease_notice` (`action: give_lease_notice`) | same file order 29.7 | phase | `leasesToolEntries` | writes `lease_notice:<leaseId>:<day>[:<year>]` markers and a notice | `renewLeasesOnNoticeDay` acts on day 185 | stale notice is year-scoped and consumed at renewal | returns `timely` vs `agreement.noticeDay` | none until renewal | source-verified |
| `terminate_lease` (`action: terminate_lease`) | same file order 29.8 | phase | `leasesToolEntries`; `leaseEarlyTerminationCents`, `leaseImprovementCompensationCents` | sets `terminated: true`, clears notices and scheduled share items | next `leaseRentNight` skips it | no parcel/field/pasture release | advisory settlement values only | stops future rent; no posting | source-verified |
| `request_rent_renegotiation` (`action: request_rent_renegotiation`) | `src/farmbench/tools/registry/land-auctions.ts` order 108 | phase | `landAuctionsToolEntries`; `hasLeaseBindingAuthority`, `renegotiateLeaseRent`, `rentRenegotiationDeadline` | appends a pending `RentRenegotiationState` | `expireRentRenegotiationsForState` in `leaseRentNight` | request expires after 14 days | returns quoted offer | no posting | source-verified |
| `negotiate_lease` (`action: negotiate_lease`) | `src/farmbench/tools/registry/community.ts` order 89 | phase | `communityToolEntries`; `hasLeaseBindingAuthority`, `renegotiateLeaseRent` | appends a second kind of pending request for the same state field | same expiry | same `RentRenegotiationState` shape, different id prefix | returns discount and request | no posting | source-verified |
| `decide_rent_renegotiation` (`action: decide_rent_renegotiation`) | `land-auctions.ts` order 108.5 | phase | `landAuctionsToolEntries`; `decideRentRenegotiationForState` | updates rent on accept, moves landlord standing | `renegotiateLeaseRent` bounds ±10 % of fair rent | refuses unknown/decided/expired/terminated | emits `RENT_RENEGOTIATION_ACCEPTED/REFUSED` | rewrites installments and parcel rent | source-verified |

## The rent clock, traced

`src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` is the only
cash-rent writer:

```
if (agreement.terminated) continue;
if (clock.day === 1 || clock.day === 215) {
  const amount = payableLeaseInstallmentCents(agreement, clock.day);
  ...
}
```

and `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents` returns
`0` for terminated, flex and crop-share agreements. `leaseRentDueToday` returns
a non-zero amount only when `currentDay` equals an installment day exactly. No
other Night pass schedules or charges lease rent; `settleDueCropShare` only
processes items the agent created with `settle_crop_share`.

| Agent sequence | Rent charged in the 365-day horizon | Field still usable? | Evidence class |
| --- | --- | --- | --- |
| `create_lease` on day 1, keep it | 2 installments (full annual rent, Day 1 and Day 215) | yes | source-verified |
| `create_lease` on day 2 or later, keep it | only the day-215 installment (day 1 already passed) | yes | source-verified |
| `create_lease` after day 215 | 0 this year (next due day 1, year+1) | yes | source-verified |
| `create_lease` day 1, `terminate_lease` before Night | 0 | yes | source-verified |
| `create_lease` day 30, `terminate_lease` day 60 | 0 (day 1 passed before creation; day 215 skipped) | yes | source-verified |
| `create_lease` day 1, `give_lease_notice` day 1 | 1 installment (day 215 skipped after day-185 renewal terminates) | yes | source-verified |
| `create_lease` with `structure: flex` or `crop_share`, never call `settle_crop_share` | 0 | yes | source-verified |
| `create_lease` with `structure: crop_share`, call `settle_crop_share` | landlord gets 50 % of the settled lot revenue | yes | source-verified |

The rent auction lots (`auction_*_rent`) open days 250–265. A win there creates
a lease after both installment days, so the lot is rent-free for the rest of the
horizon; the first charge is day 1 of the next year, outside the run.

The CRP amplification is source-derived but **not runtime-probed**: a lease on
`crp_ready_strip_35` created before day 200, enrolled with `enroll_crp` (which
only needs a timely acreage report filed by day 137, any crop, a
`program_eligible` parcel and a signed lease), pays
`crpAnnualPaymentCents(35)` at the day-200 or day-275 CRP sweep
(`src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`). Terminating
the lease on day 201 leaves no active lease at the day-275 sweep, so the day-215
installment is skipped too. The cash comes from the CRP sweep, not from a rent
payment.

## Lifecycle asymmetry (LAND-02)

| Verb | Lease | Parcel | Field | Pasture acres |
| --- | --- | --- | --- | --- |
| `terminate_lease` | `terminated: true` | kept | kept | kept |
| Day-185 renewal refusal (notice given) | `terminated: true` | kept | kept | kept |
| `buy_land` starting-lease buyout | `terminated: true` | converted to owned | kept | n/a |
| `sell_land` on an owned parcel | CRP duty only | removed | removed | n/a |

Once the lease is terminated, the parcel is still in `state.land.parcels` with
`tenure: 'leased'`. `create_lease` refuses it as `ALREADY_HELD`,
`bid_on_land_auction` refuses as `ALREADY_HELD`, `buy_land` refuses anything
that is not a starting lease, and `sell_land` refuses leased tenure. There is
no release path in the tool surface.

## Renegotiation (LAND-06, LAND-07)

Both `request_rent_renegotiation` and `negotiate_lease` append a
`RentRenegotiationState` to `state.landAuctions.renegotiations`; both are
decided by the same agent-callable `decide_rent_renegotiation`. The decision
runs `renegotiateLeaseRent`, which bounds the new rent to
`[0.9 × fair, 1.1 × fair]` where `fair = current × cycle × (1 + (50 − standing)/1000)`.
Accepting applies `offer.newAnnualRentCents`, rewrites both installments and the
parcel rent, and raises landlord standing by 1 (refusing costs 2). The agent
therefore supplies the requested number and approves it itself; the only
external bound is the ±10 % band. This reproduces the prompt's known-open
LAND-02, and LAND-07 reproduces the duplicate registration (F11-01 / LAND-01).

## Notice readout (LAND-08)

`src/farmbench/tools/registry/leases.ts#leaseNoticeStatus` returns
`noticeMissed: true` whenever `noticeFiledDay` is absent, which is the normal
state on day 10 before any notice is due, and again immediately after a
renewal consumed the old notice. The field does not test whether day 185 has
passed for the relevant term.

## Other checks performed

- Symbol ownership: the prompt names
  `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay` and
  `#missedNoticeRecurrenceDay`. Current source defines both in
  `src/farmbench/engine/lease-shared.ts` and re-exports them from `leases.ts`
  (lines 7–13), so the named path resolves but ownership has moved to the
  dependency-free leaf. `leases.ts#leaseRenews` is a live wrapper over
  `lease-engine.ts#leaseRenewsAutomatically`.
- Identity: `leaseIdentityConflict` rejects duplicate lease ids and a second
  active lease on the same parcel or pasture field; `nextLeaseSequenceId` uses
  the highest persisted suffix. Both are called by every lease creator.
- Caller economics: `create_lease` ignores a caller per-acre rent;
  `settle_crop_share` ignores structure, revenue, trigger, bonus share, price,
  landlord share and input cost. `lease_pasture` clamps caller rates to the
  published bands.
- Night idempotency: rent and uncovered-shortfall postings each carry stable
  once keys; a replayed Night cannot double-charge.
- Crop-share reservation: scheduled deliveries reserve bushels through
  `cropShareReservedQuantity`, and sale/haul paths cannot consume them first.
- Annual payment double count: `landEnterpriseReceivable` and
  `leaseRentLiability` are audit buckets excluded from NAV `total`
  (`src/farmbench/engine/scoring.ts#computeDetailedNav`), so the annual
  land-enterprise payment enters NAV once through cash.

## Limits

No runtime probe. The rent table is derived by reading the Night pass and the
tool handlers; it is not an executed season. The CRP chain is a source-derived
chain of individually verified gates, not a proven dispatcher outcome.
