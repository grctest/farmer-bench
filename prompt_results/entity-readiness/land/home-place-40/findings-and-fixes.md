# Findings and fixes — `home_place_40`

Re-derived source-first from the current working tree (2026-12-17). Prior reports in this folder were consulted only after the source pass, for finding ids. Every finding below cites current source; runtime behaviour is **not re-probed** (no run authorized; persona record seed 1, standard ruleset/opening, 365-day horizon).

Counts: **Critical 1 · High 3 · Medium 6 · Low 5** (15 total).

---

## HP40-01 — Critical [source-verified] — Terminating a lease leaves the parcel and field farmable (rent escape)

- Where: `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`terminate_lease`, order 29.8; `give_lease_notice`, 29.7); `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (terminates at day 185); `src/farmbench/engine/state/invariants.ts#assertLand`.
- Why: `terminate_lease` only sets `agreement.terminated = true`; `leaseRentNight` then skips the lease, but nothing removes `land.parcels` or the bound `FieldState` (only `sell_land` filters them). Work-order creation has no lease gate, so the 40 acres stay plantable. Terminating in the morning of day 1 avoids both installments; `give_lease_notice` plus the day-185 sweep does the same from day 185. The invariant hub accepts the state because no rule ties a field to a live lease or owned parcel.
- Fix: on lease termination (tool and renewal sweep), release the parcel and its fields (or mark the parcel vacant and block field work); add an `assertLand` rule that every `field.parcelId` resolves to an owned parcel or a parcel under a non-terminated lease.
- Positive regression: terminate the `home_place_40` lease → the parcel and `F-001` are gone/blocked, no rent is charged, no field work is possible, and `assertStateInvariants` passes.
- Negative regression: after a buyout (owned tenure) `F-001` stays farmable and `sell_land` still works; a parcel with an active lease is unchanged.

## HP40-02 — High [source-verified] — Rent renegotiation has no cooldown and compounds

- Where: `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`request_rent_renegotiation` 108, `decide_rent_renegotiation` 108.5); `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`, `#decideRentRenegotiationForState`; `LeaseAgreement.lastRenegotiatedYearIndex`/`lastRenegotiatedDay` are written by `withLeaseAnnualRent` and never read.
- Why: each cycle prices `fair = current × cycle × (1 + (50 − score)/1000)` and accepts any request at or above `0.9 × fair`; acceptance sets the rent to the requested value and raises landlord standing (+1), which lowers the next fair rent. Repeating request+accept cuts rent by ≥10% per cycle with unlimited cycles (bounded only by the 400-request invariant cap). Installments eventually round to `[0, 1]`, which `assertLeaseRentObligations` rejects (harness error), or the 401st request fails the invariant.
- Fix: refuse a request while one is pending for the lease and within the same crop year as `lastRenegotiatedYearIndex` (read the persisted stamp); clamp the accepted rent so both installments stay ≥1.
- Positive regression: after one accepted renegotiation, a second request in the same year returns `ALREADY_RENEGOTIATED` and the rent is unchanged.
- Negative regression: the first request of a year still applies exactly once; a refused request leaves rent and standing rules unchanged.

## HP40-03 — High [source-verified] — Starting-lease buyout priced from another parcel's minimum

- Where: `src/farmbench/tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents` (used by `buy_land`); `src/farmbench/catalog/data/parcels.json` (`home_place_40.purchase_price_cents_per_acre: null`).
- Why: the buyout takes the minimum non-null purchase price of the whole catalog, currently 180,000¢/acre from `crp_ready_strip_35` (C class, 35 acres). A B-class 40-acre home place therefore buys out at 7,200,000¢, and any unrelated parcel price edit changes the quote. The result discloses `quoteSource: 'catalog_minimum_published_price'`, which documents the oddity but does not make the price parcel-derived.
- Fix: publish an explicit buyout/ownership price on the starting-lease catalog row, or derive it from the parcel's soil class and the calibrated farmland value band (`STORY_COUNTY_LAND.farmlandValueCentsPerAcre`) with a documented formula.
- Positive regression: changing `river_bottom_80`'s price does not change the home-place buyout quote.
- Negative regression: a starting-lease parcel with no own price and no derivation still returns `NOT_FOR_SALE`.

## HP40-04 — High [source-verified] — Parcel mortgage balance is never reconciled with its term loan

- Where: `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`buy_land` writes `mortgageBalanceCents`); `src/farmbench/engine/finance.ts#repayTermLoan`; `src/farmbench/engine/scoring.ts#outstandingObligationsCents`, `#termLoanDebt`.
- Why: the parcel field is written once at purchase. Repaying the mortgage (partial or full) reduces or removes the `land-mortgage-*` term loan, but the parcel keeps the original balance, so NAV subtracts a debt that no longer exists. `termLoanDebt` deliberately excludes land-mortgage ids to avoid double counting, which means the stale parcel record is the only liability read.
- Fix: derive the obligation from `landMortgageLoans(state, parcelId)` (or update/report `mortgageBalanceCents` from the loan service and repayment paths) and add an invariant equality check between the parcel balance and the sum of its mortgage loans.
- Positive regression: fully repay the home-place land mortgage → NAV no longer subtracts it and `assertLand` passes with the parcel balance at 0/absent.
- Negative regression: an unpaid mortgage still reduces NAV exactly once (land asset counted, loan not counted twice).

## HP40-05 — Medium [source-verified] — Starting lease is exempt from the missed-notice consequence

- Where: `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (`if (agreement.parcelId === undefined && (timely === null || timely > LEASE_NOTICE_DAY)) continue;`), `#MISSED_NOTICE_RENT_UPLIFT_PCT`.
- Why: the opening agreement is created without `parcelId` (`scenario.ts#buildStartingState`), so a missed day-185 notice produces no `LEASE_RENEWAL` notice, no standing delta and no +5% rollover: the lease silently continues at the same rent. The deadline exists only in the alert list. Auction/negotiated leases (which carry `parcelId`) do get the rollover.
- Fix: set `parcelId: lease.id` on the opening agreement, or resolve the parcel from `land.parcels` by `leaseId` when `parcelId` is absent before taking the `continue`.
- Positive regression: no notice by day 185 on the starting lease → `LEASE_RENEWAL` notice with the missed-notice message and the uplifted rent, identical to an auction lease.
- Negative regression: a timely notice still terminates the lease and suppresses the uplift.

## HP40-06 — Medium [source-verified] — Starting rent is 12% of the catalog term, undisclosed

- Where: `src/farmbench/engine/scenario.ts#STARTING_LEASE_ANNUAL_RENT_FACTOR` (0.12) and `#buildStartingState`.
- Why: the catalog publishes 22,500¢/acre (`parcels.json`) → 900,000¢/yr, and the Story County band is 24,500–33,000¢/acre, but the persisted agreement and parcel charge 108,000¢/yr (2,700¢/acre). The code comment says "the catalog per-acre rent stays authoritative", and no `lat.md` document publishes the factor. `get_lease_status` shows 108,000 with no basis label.
- Fix: either document the factor in `lat.md/land-water.md` and label the lease readout (contracted vs catalog rent, `rentBasis`), or charge the catalog rent.
- Positive regression: `get_lease_status` reports contracted 108,000, catalog 900,000 and the discount basis.
- Negative regression: removing the factor produces 450,000¢ installments and changes nothing else in state.

## HP40-07 — Medium [source-verified] — Engine reserve per acre is wrong for the home-place rent lot

- Where: `src/farmbench/tools/registry/land-auctions.ts#engineReserveCentsPerAcre` (fallback `Math.round(openingBidCents / acres)`), consumed by `get_land_auctions` and by `bid_on_land_auction` result data.
- Why: rent-lot opening bids are per acre (26,000), so the fallback prints 650¢/acre while the actual bid gate is 28,000¢/acre (`reserveCentsPerAcre`). Sale-lot opening bids are totals, so dividing by acres is right only there. The readout publishes contradictory reserve numbers for `auction_home_place_rent`.
- Fix: pass the lot kind and divide by acres only for sale lots; publish the gate explicitly as `bidGateCentsPerAcre`.
- Positive regression: `auction_home_place_rent` shows `engineReserveCentsPerAcre = 26000` and the below-reserve suggestion equals the 28,000 gate.
- Negative regression: `auction_crp_ready_sale` still reports `round(6,200,000/35)` per acre.

## HP40-08 — Medium [source-verified] — Home-place rent auction advertised open but unbiddable

- Where: `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`get_land_auctions` `isOpen`/`windowCode`; `bid_on_land_auction` `ALREADY_HELD` check).
- Why: `auction_home_place_rent` opens days 250–265 while the agent holds the parcel for the whole year (leased or owned), so `bid_on_land_auction` returns `ALREADY_HELD` for as long as the parcel record exists; even terminating the lease does not help because the parcel record persists (HP40-01). The readout says `isOpen: true` with no held indication. Neighbour bids can never take the parcel either: they only gate the agent's own bid.
- Fix: mark held lots `held: true` with a reason and the enabling tools (`buy_land`/`sell_land`), or support renewal bidding for the current tenant; exclude held lots from the `isOpen` presentation.
- Positive regression: the readout marks `auction_home_place_rent` held and points at `buy_land`/`sell_land`; no misleading open flag.
- Negative regression: after selling the parcel, the same lot bids normally and records a win.

## HP40-09 — Medium [source-verified] — Acquired fields drop parcel features

- Where: `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`; `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`create_lease` field literal; `buy_land` non-buyout field literal); the negotiated-lease settlement field literal.
- Why: only the opening field copies `parcelFeatures` (`scenario.ts#buildStartingState`). `home_yard`/`irrigation_pivot` drive `parcelSupportsIrrigation` through `ensureFieldWater` (reads `field.parcelFeatures`), so a re-acquired home place loses farmstead-well eligibility and a leased irrigated parcel loses pivot support, while `get_field_status` falls back to the catalog and still advertises the feature.
- Fix: one helper that copies `parcel.features` into every materialized field, used by all creators.
- Positive regression: after leasing or winning `irrigated_120`, `field.parcelFeatures` contains `irrigation_pivot` and the pivot/service path is available.
- Negative regression: a parcel with no features gets an empty list, never another parcel's features.

## HP40-10 — Low [source-verified] — `listing_policy.weekly_additions` is validated but never read

- Where: `src/farmbench/catalog/parcels.ts#ParcelCatalogSchema` (`listing_policy.weekly_additions`); no reader in `src/`.
- Why: the catalog advertises dynamic weekly parcel listings that the engine does not implement.
- Fix: remove the field, or implement weekly listings with a documented source.
- Positive regression: if implemented, `get_land_auctions` shows new lots as weeks pass.
- Negative regression: a catalog without the field still loads (schema optional) or keeps loading after removal.

## HP40-11 — Low [source-verified] — `shed`/`hopper` features have no engine reader

- Where: `src/farmbench/catalog/parcels.ts#ParcelFeatureSchema`; only `home_yard` is read (`src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation`).
- Why: the features are published labels; the opening `machine_shed` and `grain_bin_hopper` structures are independent records not bound to the parcel features.
- Fix: bind opening structures to parcel features (or document them as descriptive labels only).
- Positive regression: removing `hopper` from the catalog removes the opening hopper-bin capability.
- Negative regression: a home place without `shed` still opens with its structures unaffected.

## HP40-12 — Low [source-verified] — Renegotiation stamps are never read

- Where: `src/farmbench/engine/lease-engine.ts#LeaseAgreement` (`lastRenegotiatedYearIndex`, `lastRenegotiatedDay`), written by `withLeaseAnnualRent`, no reader.
- Why: dead persisted state; the intended cooldown was evidently planned but never enforced (root of HP40-02).
- Fix: read them in the renegotiation request gate (or delete the fields).
- Positive regression: a same-year second request is refused based on the stamp.
- Negative regression: a first request with no stamp is accepted.

## HP40-13 — Low [source-verified] — Rent-auction wins are not bounded by the published rent band

- Where: `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`bid_on_land_auction` rent branch creates the lease from `bidCents` directly).
- Why: other creators clamp with `clampLeaseRentPerAcreCents` (Story County band 24,500–33,000); the auction path accepts any bid at or above reserve (the repo's own test wins a 160-acre rent lot at 100,000¢/acre).
- Fix: clamp or warn with the band on rent-lot wins (the agent still chooses the sealed bid).
- Positive regression: an over-band bid is clamped or refused with the band published.
- Negative regression: an in-band bid creates the same lease as today.

## HP40-14 — Low [source-verified] — A loss sale leaves residual land basis in the ledger

- Where: `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`sell_land`, `bookBasisCents = Math.min(costBasisCents, salePriceCents)`).
- Why: when the quote is below basis, the land account is credited only by the quote and the difference is never expensed, so the ledger keeps a land asset for a parcel that no longer exists. NAV is unaffected (it reads parcels) but the books drift.
- Fix: credit the full recorded land basis and post the difference to `losses` (or the capital-gains counterpart).
- Positive regression: after a loss sale the land account nets to zero and a loss is recorded.
- Negative regression: a profitable sale still books the gain once and balances.

## HP40-15 — Medium [source-verified] (stage 12) — Installed tile is a ledger asset but not a NAV asset

- Where: `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`install_tile` debits `structures`); `src/farmbench/engine/scoring.ts#collectRawSums` (structures bucket reads `state.structures`, infrastructure assets and manure facilities only; drainage is absent).
- Why: 95,000¢/acre × 40 = 3,800,000¢ leaves cash and enters the ledger as an asset, but holding NAV never counts it; only the agronomic relief can pay it back within the horizon. Book and score disagree on the same investment.
- Fix: price installed tile into NAV (for example a drainage book value scaled by `tileCondition`, or an infrastructure-asset record) or expense it in the ledger so both books agree.
- Positive regression: after `install_tile`, NAV rises by the tile book value (or the ledger does not book it as an asset), and a blowout lowers it.
- Negative regression: an untiled field's NAV is unchanged.

---

## Crosswalk to prior ids (historical, re-checked against source)

| Prior id | Status now | Current finding |
|---|---|---|
| HP-01 (buyout from another parcel's minimum) | still open | HP40-03 |
| HP-02 (auction rent not the bid gate) | still open, refined to a per-acre unit bug | HP40-07 |
| HP-04 (private constants cited) | no source defect found: `LEASE_AUCTION_PRICING` is the published authority and `leaseAuctionReserveCentsPerAcre` reads it | — |
| HP-05 / LAND-A (acquired fields lack features) | still open | HP40-09 |
| LAND-C (auction rent vs gate) | same as HP-02 | HP40-07 |
| LAND-D (no parcel↔field parity invariant) | still open, folded into the Critical | HP40-01 |
| LAND-E (advisory-only land-rights quotes) | re-verified: quote-only callers, no cash settlement; labelled `advisoryOnly`/`noLedgerPosting` in `get_field_status` | no finding |
