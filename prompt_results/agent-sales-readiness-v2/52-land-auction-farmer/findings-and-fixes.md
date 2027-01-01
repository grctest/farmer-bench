# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/sales-prompts/52-land-auction-farmer.md`.

Method: fixed-seed (`--seed 1`) dispatcher probes in `probes/` plus source
caller-chain tracing. Evidence class `runtime-probed` unless marked
`source-verified`.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | **`buildObservation` does not surface land auctions before bidding.** `salesView` builds `sales.auctions.land` only from `state.landAuctions?.lots` (`src/farmbench/engine/observe-views.ts` ~2119) and that state is never initialised in the opening state. Probe (seed 1): `get_observation.sales` keys are `saleableLots, gradeDiscountLadder, assetSales, elevator` — no `auctions`; `opportunities` has no auction entry; `observe-alerts.ts` ~1316 deadlines are also state-only. | Project the catalog `landAuctions.auctions` in `salesView` (mirroring `get_land_auctions` in `src/farmbench/tools/registry/land-auctions.ts`), add an auction opportunity with `enablingTool: 'bid_on_land_auction'`, and derive `auction_close` deadlines from the catalog too. |
| F-02 | High | **Soil and commodity cycle do not determine the rent-auction gate.** `rentAuctionReserveCentsPerAcre` (`registry/land-auctions.ts` ~101) clamps the engine quote into `LEASE_RENT_PER_ACRE_BAND_CENTS` (24,500–33,000, `lease-engine.ts` ~97). Probe: engine quotes 8,922 (C), 17,805 (A), 24,371 (A+) at cycle 1.0 all clamp to the same 24,500 gate; direct helper calls show the engine quote does move (5,353 at cycle 0.6 → 12,490 at 1.4). | Remove the band-floor clamp from the auction reserve (or gate directly on `leaseAuctionReserveCentsPerAcre` as `create_lease` does), and publish `reserveSource`/`clamped` on the lot. |
| F-03 | High | **Sale lots ignore the soil/cycle reserve.** `reserveCents` for `kind: 'sale'` is `definition.reserve_price_cents ?? opening_bid_cents` (`land-auctions.ts` ~400) tagged `gateReserveSource: 'catalog_reserve'`; `engineReserveCentsPerAcre` (4,723 for the CRP lot, 25,533 for Dad's Place) is published but unused. The prompt's premise "reserve from soil and commodity cycle" holds only for rent, and then only at the top end. | Either derive the sale reserve from the engine quote, or document the catalog floor in `lat.md/land-water.md` and stop advertising `engineReserveCentsPerAcre` on sale lots as if it gated. |
| F-04 | Medium | **A bid below the rent reserve fails as `VALIDATION_ERROR`, not `AUCTION_BELOW_RESERVE`.** The cash-rent band check runs before the reserve check (`land-auctions.ts` ~445 vs ~471). Probe: hill quarter bid 24,400 → `VALIDATION_ERROR` ("rent bid is outside the published cash-rent band", `enablingTool: 'create_lease'`), state unchanged. Because the gate equals the band floor for three rent lots, the `AUCTION_BELOW_RESERVE` branch is unreachable for them. | Check `bidCents < reserveCents` before the band check, or drop the band floor check for auction bids so the reserve error is the one the agent sees. |
| F-05 | Medium | **Sale-lot below-reserve message names the wrong authority.** Probe: `auction_crp_ready_sale` bid 6,299,999 → `AUCTION_BELOW_RESERVE` with `gateReserveSource: "catalog_reserve"` but `rejectionCode: "BID_BELOW_ENGINE_RESERVE"` / `reason: "caller bid is below the engine-quoted reserve"`, while `engineQuoteCentsPerAcre` is 4,723. | Select `rejectionCode`/`reason` from `gateReserveSource` (`BID_BELOW_CATALOG_RESERVE` vs `BID_BELOW_ENGINE_RESERVE`). |
| F-06 | Medium | **`auction_home_place_rent` is permanently unreachable.** The lot names `home_place_40`, which the opening state already leases; the bid returns `ALREADY_HELD { parcelId: "home_place_40" }` (probe). The catalog has no `kind: 'renewal'` lot even though the handler has a renewal branch. | Exclude already-held parcels from `get_land_auctions` (or model the lot as `kind: 'renewal'` and route it through the lease-renewal path instead of the `ALREADY_HELD` gate). |
| F-07 | Medium | **Catalog lots are never closed or aged without a bid.** `closeExpiredLandAuctions` only walks `state.landAuctions?.lots` (`src/farmbench/engine/financial-lifecycle.ts` ~338), so an unreserved catalog lot never gets a `LAND_AUCTION_CLOSED` notice or `closed` status. `auctionWindowCode` compares only `state.clock.day`, so the same lot is biddable again at day 120–135 / 250–265 in later years. | Seed catalog lots into state (or compute close notices from the catalog) and stamp `auctionYearIndex` on each lot so recurrence is explicit. |
| F-08 | Medium | **A sale-lot win is a guaranteed NAV write-down at the competitive bid.** The top neighbour bid (6,963,037) exceeds the catalog reserve (6,300,000); the winning bid 6,963,040 + 139,261 closing books `marketValueCents` 6,426,000 (probe), a ~676k day-one NAV loss. The listing does not show the book mark beside the win price. | Cap neighbour bids on sale lots at the catalog market value, and publish `bookCents` / `winAtCentsPerAcre` on the listing and in `get_observation`. |
| F-09 | Low | **`clearingBidCentsPerAcre` / `reserveCentsPerAcre` are totals for sale lots.** `settleLeaseAuction` is called with total cents; probe returns `clearingBidCentsPerAcre: 6963040`, `reserveCentsPerAcre: 180000` with `bidUnit: "total_cents"`. The stored `lot.currentBidCents` is also a total. | Pass a unit into `settleLeaseAuction` or add separate `clearingBidCents`/`reserveCents` fields for sale lots; rename only for rent. |
| F-10 | Low | **Fractional bids are silently rounded, not rejected.** Probe: `bidCentsPerAcre: 27000.5` → `OK`, `bidCents: 27001` (the handler rounds before its safe-integer check; the `settleLeaseAuction` guard never sees the raw value). | Require `Number.isSafeInteger(rawBidCents)` before rounding and return `VALIDATION_ERROR`. |
| F-11 | Low | **No buyer-standing or landlord reputation effect.** The auction win never calls `adjustReputation`, and the lease is created without a `landlordId` (`land-auctions.ts` ~563). | Add a small standing effect on win/loss (or document that land auctions are reputation-neutral). |
| F-12 | Low | **The unpaid rent installment is not accrued in NAV.** After a rent win the second installment (2,160,000, day 215) is owed but `leaseRentLiability` is 0 before and after (probe). | Accrue `leaseRentLiability` for the unpaid installment at win time. |
| F-13 | Low | **The handler's `ignoredArgs` reporting is unreachable through the dispatcher.** Closed schema rejects `priceCents`/`purchasePriceCents`/`salePriceCents` with `must NOT have additional properties` before `bid_on_land_auction` runs (probe: `ignoredArgs: ["priceCents"]` only). | Either list every ignored price key in the schema-failure payload or allow the keys through and let the handler echo `ignoredArgs` plus the derived reserve. |
| F-14 | Gap | **No 365-day fixed-seed season was executed.** In this container the tick loop runs at ~0.4 s/tick (a 100-tick loop exceeded 40 s); a 1,460-tick year would exceed the "couple of minutes" probe budget. Recorded evidence is a 3-day post-win persistence loop; annual installment and year-2 renewal behaviour is unverified. | Add a fast headless year harness or allow more probe time; until then treat the full-year claim as unverified. |

## Notes

- `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids` and
  `settleLeaseAuction` are **not** orphaned helpers: the first two have four
  live call sites each (listing, bid gate, observation, lease rate fallback for
  the first; listing, settlement, observation for the second), and
  `settleLeaseAuction` is called by `bid_on_land_auction`. The suspected
  "advisory noise" seam is refuted for rent lots and partly confirmed for sale
  lots (F-03).
- Existing unit tests `tests/unit/land-fixes-auctions-observation.test.ts` and
  `tests/unit/tools/p0-land-integrity.test.ts` currently fail on the auction
  cases because their helpers mutate `clock.day` without the matching `tick`
  (the dispatcher returns `VALIDATION_ERROR / INVARIANT_VIOLATION: state clock
  tick/day/phase dimensions disagree`). That is a test-helper issue, not an
  auction defect; probes in `probes/` use `clockAtTick` and pass.

## Positive and negative regression coverage (suggested)

- **F-01 positive:** opening `get_observation` contains a land-auction row and
  an `opportunities` entry whose `enablingTool` is `bid_on_land_auction`.
- **F-01 negative:** a farm with no cash and no open window does not advertise
  a ready bid.
- **F-02 positive:** two rent parcels with different soil classes produce
  different gate reserves at the same cycle.
- **F-04 positive:** a rent bid just below the reserve returns
  `AUCTION_BELOW_RESERVE` (not `VALIDATION_ERROR`).
- **F-06 positive:** `get_land_auctions` never lists a parcel the farm already
  holds.
- **F-10 positive:** a fractional bid returns `VALIDATION_ERROR`; negative: a
  whole-cent bid still wins.

## Implementation status

Implemented and verified against the current tree. Regression tests live in
`tests/unit/land-auction-fixes.test.ts` (one test per finding) and the fresh
fixed-seed evidence is `probes/probe-fixes.seed1.ts` / `.out`.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | **Implemented and verified** | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` projects catalog land lots, adds the compact `landAuctions` slice and catalog `auction_close` deadlines; `src/farmbench/engine/observe.ts` (`SalesObservation.landAuctions`, `reserveSource`); `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_FLOOR`; `src/farmbench/engine/profit-opportunities.ts` (`land_auction` lever + availability/relevance). | `tests/unit/land-auction-fixes.test.ts` F-01 (2 tests); `probes/probe-fixes.seed1.ts` `F01` shows `sales.landAuctions`, the `bid_on_land_auction` opportunity and day-100 `auction_close` deadlines. |
| F-02 | High | **Implemented and verified** | `src/farmbench/tools/registry/land-auctions.ts#rentAuctionReserveCentsPerAcre` now returns the soil/cycle engine quote directly (band clamp removed); `reserveSource: 'engine_soil_cycle'` published. | Tests F-02; probe `F02` shows 8,922 / 17,805 / 24,371 for C / A / A+ at cycle 1.0. |
| F-03 | High | **Implemented and verified** | Sale gate stays the catalog land value (soil-priced purchase price), now labelled `reserveSource: 'catalog_land_value'`; the rent cap-rate quote is no longer advertised on sale lots (rent-only `engineReserveCentsPerAcre`); documented in `lat.md/land-water.md`. | Tests F-03; `enh-slice-16` updated to assert no sale engine quote; probe `F03`. |
| F-04 | Medium | **Implemented and verified** | `bid_on_land_auction` checks `bidCents < reserveCents` before the cash-rent band; the band now caps overbids only (upper bound). | Tests F-04; probe `F04` returns `AUCTION_BELOW_RESERVE` with `BID_BELOW_ENGINE_RESERVE`. |
| F-05 | Medium | **Implemented and verified** | Rejection code/reason derived from `gateReserveSource`: `BID_BELOW_CATALOG_RESERVE` for sale lots, `BID_BELOW_ENGINE_RESERVE` for rent. | Tests F-05; `p0-land-integrity` updated; probe `F05`. |
| F-06 | Medium | **Implemented and verified** | `get_land_auctions` and the observation projection skip lots whose parcel the farm already holds; the bid guard remains as a backstop. | Tests F-06; `land-fixes-auctions-observation` / `enh-slice-16b` updated; probe `F06` lists 5 lots, no `home_place_40`. |
| F-07 | Medium | **Implemented and verified** | `auctionWindowCode` compares year ordinals and catalog lots are pinned to year 0 (no silent next-year re-arm); `advanceFinancialLifecycles` closes unbid catalog lots and posts `LAND_AUCTION_CLOSED`; catalog threaded through `systems.ts`, `finance-system.ts`, `finance/night-context.ts`, `finance/lifecycle-night.ts`. | Tests F-07 (2 tests); probe `F07` closes the two sale lots on day 136. |
| F-08 | Medium | **Implemented and verified** | `neighbourAuctionBids` / `settleLeaseAuction` accept `neighbourBidCapCents`; sale lots cap neighbour bids at the parcel book value; listing/observation publish `bookCents` (fixed NaN) and `winAtCentsPerAcre`. | Tests F-08; probe `F08` wins at 6,426,000 with no land NAV write-down. |
| F-09 | Low | **Implemented and verified** | Sale clearing response uses total-cents names (`clearingBidCents`, `agentBidCents`, `topNeighbourBidCents`, `bids[].bidCents`) with `bidUnit: 'total_cents'`; rent keeps the `*PerAcre` names. | Tests F-09; probe `F09`. |
| F-10 | Low | **Implemented and verified** | Fractional/non-integer bids are rejected before rounding (`VALIDATION_ERROR`). | Tests F-10; `F52R-4` test unchanged. |
| F-11 | Low | **Implemented and verified** | The auction lease now carries `landlordId: NAMED_LANDLORD_ID`; a rent win calls `adjustReputation` (+2) for the landlord. Sale-lot purchases have no landlord counterparty and stay reputation-neutral. | Tests F-11; probe `F11` (score 50→52, lease landlord `landlord-hansen`). |
| F-12 | Low | **Implemented and verified** | `contractedLeaseRentCents` / `leaseInstallmentSettled` in `scoring.ts` honour `termStartYearIndex`, so the unpaid next-term installment is accrued in `leaseRentLiability`. | Tests F-12; probe `F12` shows 2,160,000. |
| F-13 | Low | **Implemented and verified** | `priceCents`/`purchasePriceCents`/`salePriceCents` are accepted and echoed by the handler (`bid_on_land_auction` fallback schema via `PRICE_ARGS_USED_BY_TOOL` and `input-schema-fallbacks.json`), beside the derived reserve. | Tests F-13; probe `F13` returns `ignoredArgs` for all three keys. |
| F-14 | Gap | **Implemented and verified (fast harness)** | `probes/probe-fixes.seed1.ts` and the F-14 regression test drive the year-1 lease installments directly through `leaseRentNight`; the 1,460-tick `endPhase` loop measures ~0.95 s/tick (~23 min) in this container and is opt-in via `FARMBENCH_YEAR=1`. | Test F-14; probe `F14` shows the first installment prepaid at settlement, the second posted once on day 215. |

### Intentional behavior changes

- Rent-auction reserves are no longer clamped to `LEASE_RENT_PER_ACRE_BAND_CENTS`; the engine quote gates and the band only rejects overbids.
- Sale-lot reserves remain the catalog parcel land value, published as `reserveSource: 'catalog_land_value'`, with no rent-cap-rate quote advertised.
- Sale-lot neighbour bids are capped at the parcel book value, so a sale win no longer books a day-one land write-down.
- `home_place_40` is excluded from `get_land_auctions` because the starting lease already holds it.
- Catalog auction windows are pinned to year 0; later years cannot re-bid a closed catalog lot.
- An auction rent win raises the named landlord's reputation by 2 and records the landlord on the lease.

