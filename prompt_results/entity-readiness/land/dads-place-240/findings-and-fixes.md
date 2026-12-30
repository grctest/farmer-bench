# Findings and fixes — `dads_place_240`

Re-derived from current source on 2026-12-29. Evidence class for every item is `source-verified`; runtime behaviour was not re-probed (no fixed-seed dispatcher probe was authorized). Prior audit caveats L-01/L-02/L-05/L-07 in the prompt note were re-checked against today's source and are recorded as **historical**, not re-reported as open.

## Severity summary

| ID | Severity | Stage | Finding |
|---|---|---|---|
| DP-01 | High | 2, 11, 12 | Land-mortgage interest accrues only to the excluded term-loan twin; `parcel.mortgageBalanceCents` never moves, so NAV omits ~9.67M¢/yr on a 80% LTV `dads_place_240` purchase |
| DP-02 | Medium | 2, 9, 11 | A sale-auction win does not record the acquisition basis; `sell_land` computes cost basis from the catalog list price, not what was paid |
| DP-03 | Medium | 3, 10 | A lease created after day 185 keeps `noticeDay = 185` and no `noticeYearIndex`, so `get_lease_status` immediately reports `noticeMissed` and the named deadline is already overdue |
| DP-04 | Medium | 9, 12 | The only `dads_place_240` auction is a sale whose reserve equals list price and whose deterministic neighbour bids exceed it; the auction is economically dominated by `buy_land` and there is no rent auction for the parcel |
| DP-05 | Low | 6 | `withPlantingHistoryQuality` has no production caller (dead alternate history writer) |
| DP-06 | Low | 11 | `sell_land` lacks a required-argument boundary schema, so an empty call returns domain `UNKNOWN_PARCEL` rather than `VALIDATION_ERROR` |
| DP-07 | Low | 1, 2 | `buy_land`/`create_lease` build a field without `stoneLoad` (and `parcelFeatures`) while `fieldForParcel` seeds them; a bought `dads_place_240` field is stone-free |
| DP-08 | Low | 8 | `install_tile` declares no schema for its design overrides and charges a flat 95,000¢/acre regardless of the chosen 1–50 mm/day coefficient |
| DP-09 | Low | 9 | `get_land_auctions` publishes a rent cap-rate `engineReserveCentsPerAcre` (≈25,533¢/ac) beside the 790,000¢/ac sale reserve for `dads_place_240`; the sale gate only uses the catalog reserve |
| DP-10 | Low | 1, 4 | Soil class maps to texture with B+/B → `loam` and A+/A → `silt_loam`, so B+ ground is agronomically identical to B; fresh loam writes down soil-quality NAV by 848,640¢ |
| DP-11 | Low | 10 | `get_field_status` does not publish the parcel acquisition quote/market value; the high price is visible only from `get_land_auctions` (pre-purchase) or `observation.assetSales` (owned) |
| DP-12 | Medium | 12 | No fixed-seed 365-day or second-season runtime evidence was produced |

## Details and proposed regressions

### DP-01 (High) — land-mortgage interest is invisible to NAV
- **Where:** `src/farmbench/tools/registry/leases.ts#buy_land` (line 1092 writes the `land_mortgage:<parcelId>` term loan and line 1109 writes `parcel.mortgageBalanceCents`), `src/farmbench/engine/finance.ts#accrueTermLoanInterest` (line 560 capitalizes interest into `termLoans[].balanceCents`), `src/farmbench/engine/scoring.ts#outstandingObligationsCents` (line 1667 reads `parcel.mortgageBalanceCents`), `scoring.ts#computeNav` (line 934 excludes `isLandMortgageLoanId` loans from `termLoanDebt`).
- **Problem:** NAV's obligations bucket uses the parcel principal field while the live loan balance grows nightly with interest. For `dads_place_240` at 80% LTV the loan is 154,713,600¢ at 6.25% (`LAND_MORTGAGE_ANNUAL_INTEREST_BPS`), ≈ 26,485¢/day → ≈ 9.67M¢/yr that never enters NAV or the lender debt-to-NAV screen. `repay_term_loan` likewise never writes the parcel field, so a payoff leaves a stale mortgage liability in NAV.
- **Fix:** one authority — derive the land-mortgage NAV liability from `landMortgageLoans(state, parcelId)` (sum `balanceCents`) or sync `parcel.mortgageBalanceCents` in every loan mutation (accrual, service, repay, refinance) and in `lender.ts#borrowingBaseCents`/debt-to-NAV.
- **Positive regression:** `buy_land` `dads_place_240` financed, advance ≥ 30 nights, assert `NAV.obligations` includes the accrued interest and `parcel.mortgageBalanceCents` equals the live loan balance; after `repay_term_loan` the land mortgage is zero.
- **Negative regression:** a leased parcel still cannot carry a mortgage (`assertLand`), and a non-land term loan is still counted once in `termLoanDebt`.

### DP-02 (Medium) — auction purchase basis is never recorded
- **Where:** `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (sale branch, lines 620–800; no `recordPurchaseBasis` call), `src/farmbench/tools/registry/leases.ts#sell_land` (line 1325 uses `parcelCostBasisCents` from catalog `purchase_price_cents_per_acre`), `src/farmbench/engine/tax.ts#postLandSaleGain` (line 1108 reads `landBasisKey`).
- **Problem:** `buy_land` records `recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents)` (line 1084) and persists `marketValueCents`; the sale-auction path records neither. A `dads_place_240` win at the reserve-plus-neighbour clearing bid (≥ list) leaves the recorded basis at the catalog list, so the sale-time capital gain/loss and the year-end `postLandSaleGain` re-derivation use the wrong acquisition number.
- **Fix:** call `recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents)` in the auction sale branch (in addition to the ledger posting), and have `sell_land` prefer the persisted `landBasisKey` basis over the catalog quote.
- **Positive regression:** win `auction_dads_place_sale` above list, sell next year; assert `costBasisCents` = price paid + closing and `capitalGainCents` reflects the real loss.
- **Negative regression:** a `buy_land` purchase at list keeps the same baseline and a leased parcel never reports a basis.

### DP-03 (Medium) — post-day-185 leases report a missed notice immediately
- **Where:** `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` (line 236 sets `noticeDay: LEASE_NOTICE_DAY` with no `noticeYearIndex`), `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus` (line 222), `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (line 984 pushes `lease.noticeDay` in the current year).
- **Problem:** a lease created after day 185 (e.g. `create_lease` on day 250 or an auction win in the day-250–265 window) reports `noticeMissed: true` at creation and publishes an overdue day-185 deadline; the first real renewal is one crop year later.
- **Fix:** set `noticeYearIndex`/`renewalYearIndex` to `currentYearIndex + 1` when creating an agreement after `LEASE_NOTICE_DAY`, or have `leaseNoticeStatus`/`namedDeadlines` roll a passed notice day into the next crop year.
- **Positive regression:** `create_lease` `dads_place_240` on day 250 → `noticeMissed: false`, deadline due next year day 185; `get_lease_status` reports the future notice day.
- **Negative regression:** a lease created on day 60 still reports the same-year day-185 deadline; a lease created before day 185 with a filed notice is still terminated at renewal.

### DP-04 (Medium) — `dads_place_240` sale auction is economically dominated
- **Where:** `src/farmbench/catalog/data/land-auctions/auctions.json` (`auction_dads_place_sale`: reserve 189,600,000 = 790,000¢/ac × 240, opens 120 closes 135, neighbour increment 5%), `land-auctions.ts#bid_on_land_auction`, `lease-engine.ts#neighbourAuctionBids`.
- **Problem:** the only auction for the parcel is a sale whose reserve is the catalog list price and whose seed-independent neighbour bids are `reserve × standing × distance × appetite × cycle × 1.05` (≈ 1.0–1.25× list), so any winning bid costs at least list plus closing and is dominated by `buy_land` at list with no competition. There is no rent/renewal auction for `dads_place_240`, so the advertised leasing competition path does not cover this high-value parcel.
- **Fix:** either add a listed rent auction for `dads_place_240` at the engine reserve (`leaseAuctionReserveCentsPerAcre` = 25,533¢/ac at B+), or seed the sale auction below list / cap neighbour bids at reserve when no competing valuation exists.
- **Positive regression:** `get_land_auctions` for dads shows a rent lot whose reserve matches `leaseAuctionReserveCentsPerAcre(790000, 'B+', cycle)`; a winning rent bid creates a lease at the same per-acre price.
- **Negative regression:** a below-reserve bid still returns `AUCTION_BELOW_RESERVE`, and a pre-held parcel still returns `ALREADY_HELD`.

### DP-05 (Low) — dead alternate history writer
- **Where:** `src/farmbench/engine/field-history.ts#withPlantingHistoryQuality` (line 687).
- **Problem:** no production caller; planting writes history via `withFieldHistoryOncePerCropYear` in `crop-completion.ts`/`crop-operations.ts` and applies `plantingRotationQuality` in `registry-work-order-planting.ts` directly.
- **Fix:** route planting through it or remove it; do not leave two writers.
- **Positive regression:** one history row per crop-year with consistent `initialQuality`.

### DP-06 (Low) — `sell_land` boundary schema
- **Where:** `src/farmbench/tools/registry/leases.ts#sell_land` (line 1207, no `inputSchema`), `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (no `sell_land` entry).
- **Problem:** an empty `sell_land` call reaches the handler and returns `UNKNOWN_PARCEL`, not a boundary `VALIDATION_ERROR` with a named path.
- **Fix:** add `sell_land: [['parcelId', 'parcel_id']]` to `REQUIRED_TOOL_ARGS`.
- **Positive regression:** empty call → boundary `VALIDATION_ERROR`; unknown id → `UNKNOWN_PARCEL`.

### DP-07 (Low) — field initialization parity
- **Where:** `src/farmbench/tools/registry/leases.ts#buy_land` (field literal lines 1145–1167) and `create_lease` (lines 640–675) vs `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (lines 36–62).
- **Problem:** only `fieldForParcel` seeds `stoneLoad` (from `initialStoneLoadForTexture`); `buy_land`/`create_lease` omit it, so a bought `dads_place_240` loam field is treated as stone-free in NAV/agronomy while the same parcel would be seeded stony via the auction.
- **Fix:** construct every new field through one builder that stamps `stoneLoad` and `parcelFeatures`.
- **Positive regression:** `buy_land` and auction win on the same parcel produce the same `stoneLoad`/`parcelFeatures`; a no-feature parcel gains none.

### DP-08 (Low) — `install_tile` design overrides
- **Where:** `src/farmbench/tools/registry/field-work.ts#install_tile` (lines 1422–1560); `src/farmbench/engine/tile-drainage.ts#TILE_DESIGN_BOUNDS` (line 110) and `tileInstallationCostCents` (line 210).
- **Problem:** the handler accepts `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `waterwayFraction`, `wetSpotFraction` and condition overrides, but no provider-facing schema/`TOOL_ARG_KEYS_BY_NAME` entry declares them, so the override path is unreachable from a provider call; if reached, the design price is the flat 95,000¢/acre regardless of a 1–50 mm/day coefficient.
- **Fix:** either expose and price the design (cost scales with spacing/depth/coefficient) or remove the override surface.
- **Positive regression:** a 50 mm/day design costs proportionally more than the 12 mm/day default; an undeclared key is rejected at the boundary.
- **Negative regression:** the default install still costs `acres × 95,000` and is unchanged for `dads_place_240` (22,800,000¢).

### DP-09 (Low) — misleading engine reserve on a sale lot
- **Where:** `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` (lines 242–250, `engineReserveCentsPerAcre` uses `leaseAuctionReserveCentsPerAcre` for every lot).
- **Problem:** for the `dads_place_240` sale lot the read publishes `reserveCentsPerAcre: 790,000` and `engineReserveCentsPerAcre: ≈25,533` (a lexicographic rent cap-rate quote); the bid gate only uses the 189,600,000¢ catalog reserve.
- **Fix:** publish `engineReserveCentsPerAcre` only for rent/renewal lots (or label it `rentEngineReserveCentsPerAcre`).
- **Positive regression:** a sale lot shows no rent-engine quote; a rent lot still shows the matching soil/cycle reserve.

### DP-10 (Low) — soil-class to texture collapse and fresh-soil NAV write-down
- **Where:** `src/farmbench/tools/registry/leases.ts#soilTextureForClass` (line ~130) and `land-auctions.ts#soilTextureForClass` (line 32), `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (line 606).
- **Problem:** B+ and B both become `loam`, so `dads_place_240` is agronomically identical to B-class ground; the 1.01/0.96 `SOIL_RENT_MULTIPLIER` and the catalog price are the only B+ signals. `createSoil('loam')` yields N/P/K sufficiency 0.55/0.47/0.65 → soil-quality factor 0.558, a live NAV write-down of `240 × 8,000 × (0.558−1) = −848,640¢` at purchase.
- **Fix:** document the collapse, or give B+ a distinct texture/quality profile in the catalog mapping; decide whether the opening deficit is intentional.
- **Positive regression:** B+ ground maps to a distinct agronomic profile or the catalog states the mapping explicitly; the NAV write-down is reproducible from the soil state.

### DP-11 (Low) — field read omits the parcel acquisition quote
- **Where:** `src/farmbench/tools/registry/observability.ts#get_field_status` (lines 600–720) vs `src/farmbench/engine/observe-views.ts` `assetSales.parcels` (lines 2760–2795) and `land-auctions.ts#get_land_auctions`.
- **Problem:** `get_field_status` publishes `soilClass`, soil and drainage but not the parcel's `marketValueCents`, catalog price or sale quote; before purchase the high price is only visible through `get_land_auctions`, and after purchase only through `observation.assetSales`.
- **Fix:** add a `parcel` block (parcelId, acres, soilClass, tenure, marketValueCents, sale quote/net cash, enablingTool `sell_land`) to the field row.
- **Positive regression:** `get_field_status` for the owned dads field includes `parcel.marketValueCents` matching NAV; absent-state fields omit it.

### DP-12 (Medium) — no runtime probe evidence
- **Where:** verification process (no code change).
- **Problem:** no fixed-seed 365-day dispatcher run or second-season transition was executed, so runtime success and economic viability are unproven.
- **Fix:** run an authorized fixed-seed public-dispatcher probe (seed `dads-place-audit-01`, ruleset `standard`, opening `standard`, horizon 365/730) and check terminal state invariants and NAV reconciliation.
- **Regression:** the probe must fail if any DP-01…DP-03 guard regresses.

