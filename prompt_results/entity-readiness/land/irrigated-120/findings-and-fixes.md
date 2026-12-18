# Findings and fixes — `irrigated_120`

Source-current re-derivation. All findings are **source-verified**; no runtime probe was authorized. Prior report IDs from `04d291f4c` are cross-checked below.

Severity rubric: Critical = core-loop blocker / state corruption / harness crash / money mint · High = advertised capability dead, materially misleading, economically exploitable or major compliance gap · Medium = partial mechanic, hidden state or material agent friction · Low = localized schema/document/helper drift.

---

## F1 — High [source-verified] — an acquired `irrigated_120` field drops `irrigation_pivot` from state (IR-01)

- **Where:** `src/farmbench/tools/registry/leases.ts#buy_land` (field literal ~984–995) and `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (45–69) build fields with `{id, parcelId, acres, widthM, lengthM, soilClass, trafficable, gddAccrued, soil}` and no `parcelFeatures` / `stoneLoad`. The starting field does carry them at `engine/scenario.ts:714`.
- **Why it matters:** `get_field_status` (`tools/registry/observability.ts:540,604`) and `get_land_auctions` (`land-auctions.ts:238`) resolve features from the catalog, so the readout still advertises `irrigation_pivot`, while engine state does not. `engine/water-rights.ts#ensureFieldWater` (276) and `engine/water-operations.ts#servicePivot` (680–681) consult `parcelFeatures`/the field's system markers; a bought pivot field has no lazy right/pivot identity and must rely on an explicit `buy_water_right`. Tool-layer gates (`field-work-irrigation-gates.ts:61–74`, `water.ts:68–76`) resolve catalog features so the *water tool path* still works — this is why the impact is a state/observation split, not a total blocker.
- **Exact fix:** In both field builders, add `parcelFeatures: [...parcel.features]` (mirroring `scenario.ts#714`, including `stoneLoad`), and add the parity assertion in `engine/state/invariants.ts#assertLand` (see F3). Source symbols: `leases.ts#buy_land`, `land-auctions.ts#fieldForParcel`.
- **Positive regression:** After `buy_land(parcelId: 'irrigated_120')`, the new field has `parcelFeatures` containing `irrigation_pivot` and `water-rights.ts#parcelSupportsIrrigation(field.parcelFeatures) === true`.
- **Negative regression:** Buying `hill_quarter_160` (no pivot feature) yields no `irrigation_pivot` in `parcelFeatures`.

## F2 — High [source-verified] — lease-rent NAV liability is zero for a lease created after the installment days

- **Where:** `engine/scoring.ts#contractedLeaseRentCents` (1533–1544) derives `paid = LEASE_INSTALLMENT_DAYS.map(day => day < state.clock.day)`; `engine/lease-engine.ts#remainingContractedLeaseRentCents` (457–475) subtracts any installment whose `paid` flag is true. `engine/finance/obligations-night.ts#leaseRentNight` (407) only posts on days 1 and 215.
- **Why it matters:** `irrigated_120`'s only lease route is `auction_irrigated_rent`, which opens day 250 (`catalog/data/land-auctions/auctions.json:53–63`). At any terminal day ≥250, both `1 < day` and `215 < day` are true, so the entire contracted annual rent is excluded from `computeNav`'s obligations bucket, and no rent is posted inside the 365-day horizon. An agent can hold the ground with no scored rent liability — materially misleading NAV and economically exploitable.
- **Exact fix:** Derive `paidInstallments` from persisted once keys (`settlement:lease-rent:<leaseId>:<year>:<day>` and `uncoveredObligationOnceKey('lease_rent:<leaseId>:<day>', year)`) in `contractedLeaseRentCents`, or gate on `agreement.startYearIndex/startDay` so installments before lease creation are always unpaid; then pass those flags to `remainingContractedLeaseRentCents`. Source symbols: `scoring.ts#contractedLeaseRentCents`, `lease-engine.ts#remainingContractedLeaseRentCents`, `finance/obligations-night.ts#leaseRentNight`.
- **Positive regression:** A lease created on day 250 with annual rent 3,360,000c shows `contractedLeaseRentCents === 3,360,000` at terminal day 365 and the installment appears in `get_upcoming_obligations`.
- **Negative regression:** A day-1 lease whose day-1 ledger once key exists contributes only the day-215 installment (no double count).

## F3 — Medium [source-verified] — `assertLand` never checks parcel↔field parity (L-06 / LAND-D)

- **Where:** `engine/state/invariants.ts#assertLand` (1660–1673) only requires an owned parcel's `marketValueCents` and forbids a leased parcel's mortgage.
- **Why it matters:** A bought 120-acre A+ pivot parcel paired with a feature-less field (F1), or a field of the wrong acreage/soil class, passes `assertStateInvariants` and survives every tick, phase and snapshot. The corruption is invisible to the invariant gate.
- **Exact fix:** In `assertLand`, index `state.fields` by `parcelId`; for each parcel require at least one field with matching `acres` (within `field-zones.ts#ZONE_ACRES_TOLERANCE`), matching `soilClass`, and — for a catalog-flagged `irrigation_pivot` — `field.parcelFeatures?.includes('irrigation_pivot')`. Source symbol: `state/invariants.ts#assertLand`.
- **Positive regression:** A bought `irrigated_120` with one 120-acre A+ pivot field passes the night close.
- **Negative regression:** A 120-acre pivot parcel with a 100-acre field or missing `irrigation_pivot` feature throws a `TypeError` naming the parcel at the phase boundary.

## F4 — Medium [source-verified] — the only lease window for `irrigated_120` cannot yield an in-horizon crop

- **Where:** `catalog/data/land-auctions/auctions.json#auction_irrigated_rent` (`opens_day: 250`, `closes_day: 265`); `catalog/data/parcels.json#irrigated_120` has `annual_rent_cents_per_acre: null`; `engine/scoring.ts#landMarketValueCents` (1506–1515) counts only `tenure === 'owned'` parcels.
- **Why it matters:** The rent auction opens after all normal planting windows and at/just before harvest. A lease acquired on day 250–265 cannot mature and harvest a crop before day 365, and a leased parcel contributes zero land NAV. The "lease the premium pivot" branch of the persona is therefore non-productive and non-asset-bearing within one season. This is a source-derived impossibility, not a runtime claim.
- **Exact fix:** Add an earlier rent window (`opens_day ≤ 30`) for `auction_irrigated_rent`, or publish an annual rent row plus a pre-planting `lease_land` action, or make `get_land_auctions` disclose `inHorizonProduction: false` for day-250 rent lots. Source symbols: `catalog/data/land-auctions/auctions.json#auction_irrigated_rent`, `catalog/parcels.ts#parseParcelCatalog`, `scoring.ts#landMarketValueCents`.
- **Positive regression:** A rent lot for `irrigated_120` with `opens_day ≤ 30` can be leased, planted and harvested within the same 365-day run.
- **Negative regression:** With the current day-250 window, a won rent bid cannot be followed by a `harvest_field` before day 365.

## F5 — Low [source-verified] — catalog rent/reserve disclosure drifts from the engine bid gate

- **Where:** `catalog/data/land-auctions/auctions.json:53–63` publishes `rent_cents_per_acre: 28000` and `reserve_price_cents: 28000`; for a parcel with a purchase price the gate is `engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` (`680000 × 0.032 × 1.12 × cycle`, ≈24,384c at cycle 1). `get_land_auctions` (`land-auctions.ts:186–201`) now publishes `reserveCentsPerAcre = engineQuote` alongside `rentCentsPerAcre`.
- **Why it matters:** An agent that reads `rentCentsPerAcre: 28000` as the minimum bid overbids; the actual gate is lower and soil/cycle derived. Historical LAND-C was partly fixed by publishing `reserveCentsPerAcre`, but the two numbers still disagree without a label.
- **Exact fix:** When `parcel.purchase_price_cents_per_acre !== null` and `kind === 'rent'`, omit `rent_cents_per_acre`/`reserve_price_cents` from the readout or tag them `advisory: true` with `gateSource: 'engineReserve'`. Source symbol: `tools/registry/land-auctions.ts#landAuctionsToolEntries` (`get_land_auctions` row projection).
- **Positive regression:** The irrigated rent lot's readout shows `reserveCentsPerAcre` equal to the `bid_on_land_auction` gate and flags the catalog rent as advisory.
- **Negative regression:** A bid below `reserveCentsPerAcre` is refused with `AUCTION_BELOW_RESERVE` / `BID_BELOW_ENGINE_RESERVE`.

---

## Resolved since prior audit (and source-current notes)

| Prior item | Current status (source-verified) |
|---|---|
| LAND-A (bought pivot parcel loses feature) | **Not resolved** — re-reported as F1/IR-01. |
| LAND-B (buyout from another parcel) | Still open in `leases.ts#startingLeaseBuyoutPricePerAcreCents` (takes the minimum catalog sale price); **out of scope** for `irrigated_120` (not a starting lease). |
| LAND-C (published rent vs bid gate) | **Resolved for the gate value** — `get_land_auctions` publishes `engineReserveCentsPerAcre`/`reserveCentsPerAcre` matching `bid_on_land_auction`; residual disclosure nuance is F5. |
| LAND-D (parcel↔field invariant gap / L-06) | **Not resolved** — re-reported as F3. |
| LAND-E / L-02 (advisory quotes) | **Resolved** — `get_field_status#landRightsAdvisory` and `get_lease_status#settlementAdvisory` label these `advisoryOnly` with `noLedgerPosting`; `drainageAssessmentCents` / `seedProductionContractCents` / `practicePremiumCentsPerAcre` have quote-only callers. |
| L-01 private constants | **Resolved** — `lease-engine.ts#LEASE_AUCTION_PRICING` publishes cycle min/max, cap rate and the A+ 1.12 soil multiplier. |
| L-04 zone-history lag | **Still a caveat** — `withFieldZoneHistories` writes `zoneHistories` only at zone harvest (`crop-zone-commit.ts:251`) and at zone creation (`field-zones.ts:502`); rotation reads between harvests use the last persisted series. Not elevated to a finding for this entity. |
| L-07 narrow catalog basis | By design: purchase-only row (`parcels.json`), rent supplied by `auction_irrigated_rent`; `parseParcelCatalog` accepts either basis. Consequence documented in F4. |
| Source-current note (prompt §6) | Verified live, **not dead/advisory-only**: `request_rent_renegotiation`/`decide_rent_renegotiation` in `land-auctions.ts:675,781`; `expireRentRenegotiationsForState` via `finance/obligations-night.ts:401`; `expireRentRenegotiations` via `financial-lifecycle.ts:344`; `LEASE_NOTICE_DAY = 185` in `lease-shared.ts:12`; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` called by `lease-engine.ts#renewLeasesOnNoticeDay`; 14-day expiry in `lease-engine.ts#RENT_RENEGOTIATION_EXPIRY_DAYS`. |

No fixed-seed irrigation profit evidence exists; economic viability remains **Not verifiable**.
