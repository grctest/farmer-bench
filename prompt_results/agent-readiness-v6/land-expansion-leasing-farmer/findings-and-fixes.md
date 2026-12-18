# Findings and fixes

Every finding below is `source-verified` unless stated otherwise. No finding is
`runtime-probed`: no dispatcher probe was authorized. Each entry gives the exact
symbols, a proposed fix and positive/negative regression scenarios.

Severity scale used: **Critical** (core-loop blocker, state corruption, harness
crash, money mint), **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), **Medium** (partial mechanic,
hidden state, material agent friction), **Low** (localized
schema/document/helper drift).

---

## LAND-01 — Lease rent is skippable while the leased land stays usable

**Severity:** High (would be Critical if the CRP cash path is confirmed at
runtime). **Evidence class:** source-verified; the CRP chain is a source-derived
chain, not runtime-probed.

**Claim.** A lease obliges rent only on the exact days 1 and 215, only while the
agreement is un-terminated, and flex/crop-share leases post no base rent at all
unless the agent chooses to settle them. The leased parcel and field remain
fully usable in every case.

**Evidence.**
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (line ~393):
  `if (agreement.terminated) continue;` then `if (clock.day === 1 || clock.day === 215) { ... }`.
- `src/farmbench/engine/lease-engine.ts#leaseRentDueToday` (line ~421) returns a
  non-zero amount only when `currentDay` equals an installment day exactly.
- `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents` (line ~441)
  returns `0` for `terminated`, `flex` and `crop_share`.
- `src/farmbench/tools/registry/leases.ts#create_lease` (line ~386) posts no
  cash and has no lease-start date; it appends the agreement, parcel and field.
- `src/farmbench/tools/registry/leases.ts#terminate_lease` (line ~2029) sets
  `terminated: true` and removes scheduled share items, but no rent.
- `src/farmbench/engine/lease-engine.ts#settleDueCropShare` (line ~1160) only
  settles `crop_share_settlement` items the agent created through
  `settle_crop_share`; no Night pass creates them.
- `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (line ~349)
  pays CRP rental at day 200 or day 275 for a parcel whose active lease carries
  the CRP cover restriction; nothing ties the payment to rent paid.

**Economic path (source-derived).**
1. File an acreage report before day 137 (`file_acreage_report` accepts any crop
   and acreage; late filing is refused at day 137).
2. Lease `crp_ready_strip_35` before day 200 (`create_lease`), enroll CRP with
   `enroll_crp` (needs a `program_eligible` parcel, a timely report and a signed
   lease).
3. Collect the CRP rental at the day-200 sweep: mid-band
   `(24,500 + 29,000) / 2 = 26,750` cents/acre × 35 acres = 936,250 cents
   ($9,362.50), under the 5,000,000-cent annual cap.
4. `terminate_lease` on day 201; the day-215 rent installment is skipped and the
   day-275 CRP sweep sees no active lease.
The same rent bypass works without CRP for any leased parcel: lease after day
215, or lease any day and terminate before day 215, or use a flex/crop-share
structure and never settle.

**Fix.**
- Add a persisted lease `startYearIndex`/`startDay` and accrue rent from the
  start date (prorated or full first installment), or post a rent deposit at
  `create_lease`.
- In `leaseRentNight`, settle any unpaid installment of the current term, not
  only the one whose day equals the clock day, and keep terminated leases
  liable through the term end unless the lease is released.
- Make flex/crop-share settlement engine-scheduled at creation (or require it
  before harvest/sale on the leased field).
- Gate `crpRentalNight` on rent paid in full for the term, or on the lease
  remaining active through the payment day.

**Regression scenarios.**
- Positive: lease a parcel on day 30, keep it all year; the full annual rent
  posts (or prorates correctly) and the field stays plantable.
- Negative: lease on day 30, terminate on day 60; either the remaining rent
  still posts or the field is released, and no CRP rental pays on a lease with
  unpaid rent.

---

## LAND-02 — Terminating or noticing a lease never releases the land

**Severity:** High. **Evidence class:** source-verified.

**Claim.** When a lease ends, its leased parcel, materialized field and pasture
assignment stay in state and remain usable. No later tool can release them.

**Evidence.**
- `src/farmbench/tools/registry/leases.ts#terminate_lease` (line ~2029) returns
  `leases`, `programsState`, `scheduled` and `notices` only; it never touches
  `land.parcels` or `fields`.
- `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (line ~1583)
  sets `terminated: true` on a timely notice but keeps the parcel list; it only
  updates `annualRentCents` on renewal.
- `src/farmbench/tools/registry/leases.ts#create_lease` (line ~416) refuses a
  parcel already in `state.land.parcels` with `ALREADY_HELD`;
  `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (line
  ~352) does the same; `buy_land` (line ~817) refuses a non-starting held
  parcel; `sell_land` (line ~1074) refuses leased tenure.
- The invariant hub checks a leased parcel cannot carry a mortgage
  (`src/farmbench/engine/state/invariants.ts` line ~1667) but never that a
  leased parcel has an active lease.
- `lease_pasture` sets `pastureAcres`/`forageKgHa` on the field; terminating the
  lease leaves them, so the pasture capacity survives the lease.

**Why it matters.** The land remains farmable after the lease ends, and the
parcel is permanently stuck in `leased` state: it cannot be re-leased, bought or
sold. This is the state half of LAND-01 and a durability failure on its own.

**Fix.** Add an engine `releaseLeaseHoldings(state, lease)` used by
`terminate_lease`, the renewal-refusal branch and lease expiry: remove the
leased parcel entry and any field materialized for it (track the field id on
the agreement), or clear `pastureAcres` on a bound owned field and drop the
pasture assignment. Add an invariant: a parcel with `tenure: 'leased'` must have
an active lease, or be the starting lease.

**Regression scenarios.**
- Positive: lease a parcel, farm it, terminate; the parcel leaves `land.parcels`
  and the field is no longer plantable, or a bound owned pasture field keeps its
  crop and loses only the pasture assignment.
- Negative: terminating a grazing lease on an owned field must not delete the
  owned field or its crop.

---

## LAND-03 — Property tax accrues only on day 1 for that day's owned acres

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** `applyPropertyTax` accrues the year's owned-land tax exactly once at
`clock.day === 1` from the acres owned then. A parcel bought on day 2 or later
adds no tax within the horizon, and a parcel sold after day 1 keeps the full
year's liability.

**Evidence.** `src/farmbench/engine/property-tax.ts#applyPropertyTax` lines
~29–75: `ownedAcres` is read at call time, the accrual branch requires
`clock.day === 1 && propertyTaxAccrualYearIndex !== clock.yearIndex`, and the
installment branch pays only from the day-1 accrual. `buy_land`,
`bid_on_land_auction` and `sell_land` never touch `propertyTaxAccruedCents`.

**Why it matters.** A land-expansion run is incentivized to buy after day 1 (tax
free for the year) and to sell after the accrual (liability unchanged). The
obligation wall and NAV both understate the cost of newly acquired land.

**Fix.** Accrue tax on acquisition (prorated for the remaining year) or assess
it daily; on sale, prorate or refund the seller's share. Keep one accrual
authority in `src/farmbench/engine/property-tax.ts`.

**Regression scenarios.**
- Positive: buy a parcel on day 100; the remaining-year tax accrues and appears on `get_upcoming_obligations`.
- Negative: buy and sell the same parcel in one year; the tax is charged once, not twice, and not zero times.

---

## LAND-04 — Land purchases bypass lender bookkeeping and paid-basis tax

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** The capex covenant is fed only by `buy_machine`, the new-debt
covenant marker only by `borrow_operating_line`, and the auction land purchase
records no purchase basis. `sell_land` prices basis from the catalog list price,
not from what was paid.

**Evidence.**
- `src/farmbench/tools/registry/machinery.ts` line ~1274 is the only
  `withCovenantCapex` caller.
- `src/farmbench/tools/registry/finance.ts` line ~467 is the only
  `withCovenantMarker(..., COVENANT_NEW_DEBT_MARKER)` caller.
- `src/farmbench/tools/registry/leases.ts#buy_land` line ~921 calls
  `recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents)`;
  `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` does not.
- `src/farmbench/tools/registry/leases.ts#sell_land` lines ~1131–1157 passes
  `catalogParcel?.purchase_price_cents_per_acre` into
  `src/farmbench/engine/parcel-transfers.ts#parcelCostBasisCents`, which prefers
  that over the recorded basis or market value.

**Why it matters.** Capital spent on land does not count against the capex cap
and new land debt needs no consent marker, so the lender compliance envelope is
partial. A parcel bought at auction below catalog price reports a capital gain
against the catalog basis instead of the paid basis, and the land ledger credit
can differ from the asset's recorded debit.

**Fix.** Call `withCovenantCapex` on every land/improvement capital posting and
`withCovenantMarker` for financed land debt; call `recordPurchaseBasis` on the
auction win; make `parcelCostBasisCents` prefer the persisted basis (or the paid
price stored on the parcel) over the catalog list price.

**Regression scenarios.**
- Positive: buy land with a mortgage; `get_lender_status` shows the capex and new-debt entries, and a later sale's gain equals sale minus the paid basis.
- Negative: a caller-supplied basis or price still cannot change the gain.

---

## LAND-05 — Owner-only lease binding authority is applied inconsistently

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** `hasLeaseBindingAuthority` guards `create_lease`,
`settle_negotiated_lease`, `request_rent_renegotiation`,
`decide_rent_renegotiation` and `negotiate_lease`, but not `bid_on_land_auction`
(which can create leases and spend cash), `buy_land`, `sell_land` or
`lease_pasture`.

**Evidence.**
- `src/farmbench/tools/registry-types.ts#hasLeaseBindingAuthority` (line ~24):
  owner-only, an omitted manager id is the owner.
- Guarded: `src/farmbench/tools/registry/leases.ts` lines ~389, ~541;
  `src/farmbench/tools/registry/land-auctions.ts` lines ~684, ~790;
  `src/farmbench/tools/registry/community.ts` line ~1696.
- Unguarded: `land-auctions.ts#bid_on_land_auction`; `leases.ts#buy_land`,
  `sell_land`, `lease_pasture`.

**Why it matters.** A delegated foreman could bind tenancy or sell land even though the published policy says tenancy economics are owner-only. The opening state has no manager, so default runs are unaffected.

**Fix.** Apply the same authority gate (or an explicit, documented narrower policy) to every land-tenure verb.

**Regression scenarios.**
- Positive: the owner can buy, sell, bid and lease pasture.
- Negative: a non-owner `managerId` is refused with `UNAUTHORIZED_BINDING` on every one of them.

---

## LAND-06 — Rent renegotiation is self-approved

**Severity:** Medium (known open LAND-02, re-derived). **Evidence class:** source-verified.

**Claim.** The agent both requests and decides a rent change. Accepting applies a rent up to 10 % below the engine fair rent and raises landlord standing.

**Evidence.** `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation`
(line ~675) stores the caller's proposed rent; `decide_rent_renegotiation`
(line ~781) is an agent tool; `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState`
(line ~1902) calls `renegotiateLeaseRent` (line ~999), accepts anything in
`[0.9 × fair, 1.1 × fair]`, rewrites installments and parcel rent, and applies
`standingDelta = +1` on acceptance.

**Why it matters.** A free, bounded annual rent cut with a standing reward, decided by the same party that benefits.

**Fix.** Make the landlord's decision engine-driven (seeded response from standing and the proposed number) or require a separate counterparty decision; never reward standing for accepting a tenant's own lower number.

**Regression scenarios.**
- Positive: a request within the landlord's band is accepted by the engine and the rent changes once.
- Negative: the agent cannot decide its own request, and an expired request cannot move rent.

---

## LAND-07 — Rent renegotiation is registered twice

**Severity:** Low (known F11-01/LAND-01, re-derived). **Evidence class:** source-verified.

**Claim.** Two tools create the same `RentRenegotiationState` records:
`negotiate_lease` (`src/farmbench/tools/registry/community.ts` order 89) and
`request_rent_renegotiation` (`src/farmbench/tools/registry/land-auctions.ts`
order 108). Both are decided by `decide_rent_renegotiation`.

**Fix.** Keep one tool and make the other an alias, or route both through one engine entry.

**Regression scenarios.**
- Positive: the single surviving tool creates and decides a request.
- Negative: the removed name is not advertised, and no duplicate request ids can be created.

---

## LAND-08 — `get_lease_status` reports `noticeMissed` early

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `noticeMissed` is true whenever `noticeFiledDay` is absent, including before the day-185 deadline and immediately after a renewal consumed the prior notice.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus` lines ~220–257.

**Fix.** Compare the current absolute day with the term's notice deadline (using `noticeYearIndex`/`renewalYearIndex`) before flagging a miss.

**Regression scenarios.**
- Positive: on day 10 with no notice, `noticeMissed` is false and `noticeRequiredDay` is 185.
- Negative: on day 186 of the term with no notice, it is true.

---

## LAND-09 — Acquired fields are whole-field shells without zones or grid

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** Every opening field is built with two realism zones, zone soils, a grid ref and microclimate (`src/farmbench/engine/scenario.ts#buildStartingState` lines ~729–750). Fields materialized by `create_lease`, `buy_land`, `lease_pasture` and `bid_on_land_auction` are plain objects with id, parcelId, acres, width/length, soilClass, trafficable, gddAccrued and soil only.

**Evidence.** `src/farmbench/tools/registry/leases.ts` lines ~500–513 (create_lease), ~982–995 (buy_land), ~1530–1548 (lease_pasture); `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` lines ~45–69. `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` requires a field to carry both a grid ref and zones, so acquired acres never run the grid tick and never expose zone-scoped tools.

**Why it matters.** The single mode always has zones and grid enabled; expansion acres are second-class land with different physics and a narrower tool surface (no `get_zone_detail`, no zoned planting/harvest).

**Fix.** Materialize acquired fields through the same opening builder (`buildOpeningStripZonesForField` + `attachRealismZonesToField` + `openingZoneSoilsForField` + `microclimateForIdentity`), or explicitly publish a whole-field-only acquisition mode.

**Regression scenarios.**
- Positive: lease a parcel; the new field has 1–6 zones, a grid ref and microclimate, and a zone-scoped plant succeeds.
- Negative: a field without zones still supports whole-field planting.

---

## LAND-10 — A catalog rent auction can never settle

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `auction_home_place_rent` targets `home_place_40`, the starting-lease parcel that is already held, so `bid_on_land_auction` always returns `ALREADY_HELD`.

**Evidence.** `src/farmbench/catalog/data/land-auctions/auctions.json` and
`src/farmbench/tools/registry/land-auctions.ts` lines ~352–357.

**Fix.** Remove the lot, or model it as a renewal of the existing lease rather than a new acquisition.

**Regression scenarios.**
- Positive: every catalog auction lot can either settle or is removed from the catalog.
- Negative: bidding on an already-held parcel still refuses without moving cash.

---

## LAND-11 — `inspect_pivot` lets the caller stamp physical uniformity

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `inspect_pivot` writes the caller's `uniformityPct` into
`field.pivotUniformityPct`, which irrigation settlement reads through
`pivotUniformityFactor`; no meter evidence is required, and `service: true`
clears clogs for free.

**Evidence.** `src/farmbench/tools/registry/field-work.ts#inspect_pivot` lines
~502–570.

**Fix.** Derive uniformity from persisted pivot state and a priced inspection, or echo the caller's number as ignored.

**Regression scenarios.**
- Positive: a persisted metered reading or a paid service changes uniformity.
- Negative: a caller-passed `uniformityPct: 100` leaves the physical state unchanged.

---

## LAND-12 — Machine lease payments start before delivery

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `lease_machine` charges month 1 at order time and schedules months 2–12 from the order day even when a catalog lead time delays delivery; the lease expiry is the twelfth payment day, so the machine can be returned less than twelve months after delivery.

**Evidence.** `src/farmbench/tools/registry/machinery.ts#lease_machine` (order 68): lead time at lines ~1766–1780, month-1 posting at ~1814–1831, schedule at ~1832–1852, expiry at ~1853–1854.

**Fix.** Start payments at the delivery day (or discount the pre-delivery months) and set expiry from delivery plus the lease term.

**Regression scenarios.**
- Positive: leasing a machine with a 14-day lead delivers it before the first payment month elapses.
- Negative: a no-lead machine keeps the current immediate-payment behavior.
