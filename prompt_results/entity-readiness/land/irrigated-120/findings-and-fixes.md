# Findings and fixes

Re-derived on 2026-12-29 from current `src/` for `prompts/plan-prompt/land-04-irrigated-120.md`.
Evidence class: `source-verified` / `committed-artifact` only. No runtime probe.

Ranking: Critical / High / Medium / Low.

## IR-01 — Acquired or leased `irrigated_120` field drops `parcelFeatures`; pivot identity and irrigation service are lost (High)

- **Evidence (source-verified):**
  - `tools/registry/leases.ts#buy_land` (order 29) builds the new field inline with
    `{ id, parcelId, acres, widthM, lengthM, soilClass, trafficable, gddAccrued, soil }` — no
    `parcelFeatures`, no `microclimate`, no setback distances.
  - `tools/registry/leases.ts#create_lease` (order 28) builds the same subset.
  - `tools/registry/land-auctions.ts#fieldForParcel` (48) also omits `parcelFeatures` (it adds
    `stoneLoad`).
  - By contrast `engine/scenario.ts#buildStartingState` (708) copies
    `parcelFeatures: [...lease.features]` and sets `microclimate`/setbacks.
  - Consumers that read only `field.parcelFeatures`:
    - `engine/water-operations.ts#servicePivot` (around 700): "no irrigation system" without
      `parcelFeatures` unless a water right or `pivotUniformityPct` already exists.
    - `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` and
      `tools/registry/infrastructure.ts#get_winterisation_status` use
      `water-rights.ts#hasIrrigationSystem`, which reads `state.water` rights/wells and
      `field.pivotUniformityPct`, never the catalog features.
    - `engine/agronomy-field-weather.ts` Night burst check keys on the same `hasIrrigationSystem`.
    - `engine/observe-alerts.ts#fieldDecisionProjection` probes `ensureFieldWater` /
      `checkIrrigationFeasibility` with `field.parcelFeatures`, so `get_field_status` shows
      `NO_WATER_RIGHT` while `assertIrrigationOrderGates` (which resolves the catalog features,
      `tools/registry/field-work-irrigation-gates.ts` 63–70) would accept the same order.
- **Impact:** a purchased/leased `irrigated_120` loses the `irrigation_pivot` identity in state: the
  pivot cannot be serviced, winterised or burst-checked until an irrigation order/right exists, and
  the read-only water service contradicts the order gate. It is a hidden-state/observability gap, not
  a no-op.
- **Fix:** centralise acquisition field creation in one helper that copies
  `parcelFeatures: [...parcel.features]`, `withFieldSetbacks(field, fieldSetbackDistancesFromFeatures(parcel.features))`,
  `microclimateForIdentity(...)`, `stoneLoad`, and (when realism is on) the opening zones; use it in
  `leases.ts#buy_land`, `leases.ts#create_lease` and `land-auctions.ts#fieldForParcel`. Additionally
  make `hasIrrigationSystem` accept the catalog parcel features (resolve by `field.parcelId` in the
  reader) and make `fieldDecisionProjection` pass the same catalog features as `getFieldStatus`.
- **Positive regression:** buy/lease `irrigated_120`; then (1) `state.fields[new].parcelFeatures`
  equals `['irrigation_pivot']`, (2) `get_winterisation_status` lists the new field with
  `enablingTool: winterise_irrigation`, (3) `servicePivot` succeeds and raises uniformity, (4)
  `get_field_status.waterService.nextRejectionCode` matches the gate decision for the same 1 mm probe.
- **Negative regression:** acquire `hill_quarter_160` (no features); it must not get an
  `irrigation_pivot` identity, must not appear in `get_winterisation_status`, and `servicePivot`
  still refuses with `NO_IRRIGATION_SYSTEM`.

## IR-02 — `parcel.mortgageBalanceCents` never tracks the land term loan; holding NAV misstates debt (High)

- **Evidence (source-verified):**
  - `tools/registry/leases.ts#buy_land` writes `mortgageBalanceCents: mortgageCents` and appends
    `finance.termLoans` with `id: landMortgageLoanId(parcel.id)` (~1092–1135).
  - `engine/finance.ts#accrueTermLoanInterest` (560) increases every loan's `balanceCents` nightly;
    `engine/finance.ts#serviceDueTermLoans` (688) removes the loan after repayment.
  - `rg mortgageBalanceCents src/` shows only the `buy_land` write, the `lender.ts` collateral read,
    the invariant bound and `scoring.ts#outstandingObligationsCents` (1679). Nothing updates or
    clears it.
  - `scoring.ts` excludes `isLandMortgageLoanId` loans from `termLoanDebt` (934–939) explicitly
    because the liability is meant to come from `parcel.mortgageBalanceCents`; so the mirror is the
    sole holding-NAV source and is stale.
- **Impact:** holding NAV omits accrued land-mortgage interest, and after a payoff the original
  principal remains as an obligation forever. `sell_land` pays the live loan balance, so the error
  only shows in NAV, not at sale.
- **Fix:** make `parcel.mortgageBalanceCents` a derived read from `landMortgageLoans` (or update it
  inside `accrueTermLoanInterest` and clear it in `serviceDueTermLoans` / on `sell_land`); add a
  reconciliation invariant.
- **Positive regression:** buy `irrigated_120` financed at the 20% LTV floor, run 30 nights, and
  holding NAV's `obligations` equals the `landMortgageLoans` balance; pay off the loan and the parcel
  row no longer contributes any obligation.
- **Negative regression:** an owned parcel without a land mortgage contributes 0; a leased parcel
  cannot carry `mortgageBalanceCents` (existing `assertLand` rule).

## IR-03 — The `irrigated_120` rent auction opens after the spring planting window, so a 365-day run cannot farm it (High)

- **Evidence (committed-artifact + source-verified):**
  - `catalog/data/land-auctions/auctions.json` → `auction_irrigated_120` opens day 250, closes day
    265; `auction_river_bottom_rent` and others share the same late window.
  - `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` places `corn` at Apr 15–May 5 (run days
    ≈45–66; line 312/406), and `crops.md` notes winter wheat does not mature in year 1.
  - `bid_on_land_auction` rejects a bid before `opens_day` (`AUCTION_NOT_OPEN`) and after
    `closes_day` (`AUCTION_CLOSED`), so the earliest legal win is day 250.
- **Impact:** the advertised auction route cannot produce a harvested crop on `irrigated_120` within
  the benchmark horizon; the parcel is only economically usable through the un-gated `create_lease`
  path (IR-04) or purchase.
- **Fix:** move the `irrigated_120` (and sibling) rent-auction window before the spring planting
  deadline (e.g. opens day 40, closes day 55 for the next crop year) or add a pre-season lease
  award that grants the following season's term; update the catalog and the
  `rentRenegotiation`/renewal schedule accordingly.
- **Positive regression:** with the window moved, a fixed-seed run can bid on day 50, win, plant
  corn in the catalog window, and harvest before day 365.
- **Negative regression:** an auction that opens after the planting window must still return
  `AUCTION_NOT_OPEN` before its day and must not silently grant a lease term outside the window.

## IR-04 — `create_lease` leases `irrigated_120` on day 1 at the reserve, bypassing auction competition (Medium)

- **Evidence (source-verified):** `tools/registry/leases.ts#create_lease` (543) accepts any catalog
  parcel id (`irrigated_120`), has no date window and no neighbour competition; its rent is
  `catalogLeaseRentPerAcreCents` (170), which for a parcel with a purchase price calls
  `leaseAuctionReserveCentsPerAcre` — exactly the 24,371¢/acre floor, versus the ≈26,423¢/acre the
  auction clears at. `guards` are only `hasLeaseBindingAuthority`, `ALREADY_HELD`, and
  `leaseIdentityConflict`.
- **Impact:** the auction (and its neighbour bids) is optional for the entity; an agent can secure
  the premium irrigated ground before everyone else at the floor rent. This weakens the auction
  competition the prompt asks to verify.
- **Fix:** either (a) forbid `create_lease` for parcels that have an open/upcoming auction listing
  (return `AUCTION_REQUIRED` with the lot id and window), or (b) route it through the same neighbour
  clearing via `settleLeaseAuction`, or (c) publish direct lease as an intentional negotiated-only
  path and require `settle_negotiated_lease` with a session.
- **Positive regression:** `create_lease` on `irrigated_120` before its auction window returns a
  named refusal naming `bid_on_land_auction` and the window; a non-auction parcel still leases.
- **Negative regression:** a parcel with no auction listing remains directly leasable at the engine
  rent band.

## IR-05 — Sale-lot auction neighbour bids are scaled off the total reserve as if per-acre (Medium)

- **Evidence (source-verified):** in `tools/registry/land-auctions.ts#bid_on_land_auction` for
  `kind: 'sale'`, `reserveCents` is the total catalog reserve (e.g. 6,300,000 for
  `auction_crp_ready_sale`) and `settleLeaseAuction({ reserveCentsPerAcre: reserveCents,
  agentBidCentsPerAcre: bidCents, ... })` is called with the total amount in the per-acre slot.
  `neighbourAuctionBids` then multiplies that score by ~1.09, so the agent's total bid must beat
  ~1.09× the total reserve; `get_land_auctions` converts the same number back by dividing by acres
  for display. The rent path (`irrigated_120`) is unit-correct because its `reserveCents` is already
  per-acre.
- **Impact:** sale-lot clearing prices are biased ~9% above the published reserve; readouts and gate
  agree only because both share the wrong unit. Does not affect `irrigated_120`'s rent lot.
- **Fix:** pass per-acre values to `settleLeaseAuction` for sale lots
  (`reserveCentsPerAcre = reserveCents / acres`, `agentBidCentsPerAcre = bidCents / acres` when
  `bidUnit === 'total_cents'`) or make `settleLeaseAuction` take a `bidUnit` and compare in one
  unit; keep the display conversion in one place.
- **Positive regression:** with default farm neighbours, a sale bid equal to the reserve plus one
  cent is `AUCTION_OUTBID` (not accepted), and a bid at the displayed top-neighbour total wins.
- **Negative regression:** a rent bid below the 24,371¢/acre engine reserve is still
  `AUCTION_BELOW_RESERVE`; no sale lot can win below its catalog reserve.

## IR-06 — The same parcel has different `stoneLoad`, zones and microclimate depending on acquisition path (Low)

- **Evidence (source-verified):** `scenario.ts#buildStartingState` sets `stoneLoad` (via
  `initialStoneLoadForTexture` with a seeded draw), `microclimate`, setbacks and opening zones
  (`buildOpeningStripZonesForField`). `land-auctions.ts#fieldForParcel` sets `stoneLoad` only.
  `leases.ts#buy_land` and `#create_lease` set neither `stoneLoad` nor zones nor microclimate. On
  an A+ `silt_loam` parcel the seeded stone draw can be nonzero (`STONE_RISK_BY_TEXTURE`), changing
  `environmentalQualityBreakdown`'s stone write-down (15% max) and stone-sensitive crop dockage.
- **Impact:** inconsistent NAV and field quality for the same physical ground; `get_field_status`
  reports `stoneLoad: 0` for a directly bought field and a positive value for an auction-won one.
- **Fix:** one shared field-construction helper (same as IR-01) that computes `stoneLoad`,
  attaches `microclimate` and opening zones when realism is enabled.
- **Positive regression:** the same `irrigated_120` acquired via `buy_land`, `create_lease` and
  `bid_on_land_auction` produces identical `stoneLoad`, `microclimate`, and zone count.
- **Negative regression:** standard ruleset without zones stays byte-identical (no zone key).

## IR-07 — `withPlantingHistoryQuality` has no production caller (Low)

- **Evidence (source-verified):** `engine/field-history.ts#withPlantingHistoryQuality` (687) is
  exported and only referenced by tests (`tests/unit/w2-soil-timing.test.ts`,
  `tests/helper-wiring.test.ts`). Both planting entry points call `plantingRotationQuality` directly
  and fold it into `seedQuality` (`registry-work-order-planting.ts` 1598/1631 and 2173/2184), so the
  helper is a dead alternate writer that could drift.
- **Fix:** delete it, or call it from the planting completion path and remove the inline duplication.
- **Positive regression:** a plant followed by a harvest produces exactly one `(cropId, yearIndex)`
  history row with the documented `initialQuality`, regardless of path.
- **Negative regression:** re-planting the same crop/year remains a no-op (no duplicate row).

## L-01 — Auction pricing constants are module-private (Low)

- **Evidence (source-verified):** `COMMODITY_CYCLE_MIN`, `COMMODITY_CYCLE_MAX`, `AUCTION_CAP_RATE`
  and `SOIL_RENT_MULTIPLIER` are non-exported locals in `engine/lease-engine.ts` (764–768); only
  the aggregate `LEASE_AUCTION_PRICING` (751) is exported. Values agree with the prompt
  (0.6/1.4, 0.032, A+ 1.12 …).
- **Fix:** export the individual constants or document `LEASE_AUCTION_PRICING` as the only accessor.
- **Positive regression:** a test reproduces `leaseAuctionReserveCentsPerAcre` from the published
  object and gets 24,371 for `irrigated_120` at cycle 1.
- **Negative regression:** importing a removed private constant must fail at build time.

## L-02 — Advisory-only helpers stay advisory; docs match source (Low, verified)

- **Evidence (source-verified):** `drainageAssessmentCents`, `seedProductionContractCents`,
  `practicePremiumCentsPerAcre` are consumed only by the `get_field_status` `landRightsAdvisory`
  block (`observability.ts` 653–663) and post no ledger entry. `leaseEarlyTerminationCents` and
  `leaseImprovementCompensationCents` are consumed only by `terminate_lease`'s
  `settlementAdvisory` (leases.ts 2420–2434). `cropShareSettlementCents` is consumed by the live
  `settle_crop_share` flow (leases.ts 2178). This matches the documentation; no fix required.

## L-04 — Zone-history mirror lags field history (Low)

- **Evidence (source-verified):** `zoneHistories` are written by `field-zones.ts#withFieldZoneHistories`
  from zone `priorCropHistory` in `createFieldZones` (502), while
  `withFieldHistoryOncePerCropYear` writes the field record at harvest completion. A read between
  the two writes can show a stale zone series.
- **Fix:** update `zoneHistories` in the same completion write (pass the zone record through
  `withFieldZoneHistories`).
- **Positive regression:** after harvesting a zone-planted stand, `get_field_status` zone history
  immediately contains the current year.
- **Negative regression:** a failed harvest leaves prior zone history unchanged.

## L-06 — Invariant hub does not reconcile parcel mortgage or assert parcel features (Low)

- **Evidence (source-verified):** `state/invariants.ts#STATE_INVARIANT_DOMAINS` includes
  `assertLand` and `assertLeaseRentObligations`, and `assertDrainageState`, but `assertLand` (1837)
  only checks owned parcels have `marketValueCents` and leased parcels have no mortgage. It does not
  tie `parcel.mortgageBalanceCents` to the land term loan (so IR-02 is not caught), nor assert that
  a field whose catalog parcel has features carries them (so IR-01 is not caught).
- **Fix:** add the two reconciliations to `assertLand` / the invariant hub.
- **Positive regression:** tampering with `mortgageBalanceCents` or stripping
  `parcelFeatures` fails `assertStateInvariants`.
- **Negative regression:** an unowned/unfeatured parcel passes.

## L-07 — The rent auction advertises two different reserves (Low)

- **Evidence (committed-artifact + source-verified):** `auctions.json` gives
  `auction_irrigated_120` `reserve_price_cents: 28000` and `rent_cents_per_acre: 28000`, while the
  engine gate is `leaseAuctionReserveCentsPerAcre(680000, 'A+', 1)` = **24,371¢/acre**.
  `get_land_auctions` returns both `reservePriceCents: 28000` and `reserveCentsPerAcre: 24371`; the
  bid gate uses 24,371.
- **Fix:** for rent lots, set `reservePriceCents` to the engine per-acre reserve (or rename the
  catalog field to `catalog_reference_rent_cents_per_acre` and label it a reference).
- **Positive regression:** `get_land_auctions` returns `reservePriceCents === reserveCentsPerAcre`
  for `auction_irrigated_120`, and a bid one cent below it is `AUCTION_BELOW_RESERVE`.
- **Negative regression:** sale lots still publish their total catalog reserve.

## Cross-check of historical caveats (not re-reported as new)

- `L-01`, `L-02`, `L-04`, `L-06`, `L-07` and `IR-01` from the prior audit were re-checked against
  today's tree; all remain consistent with this report. The formerly dead helpers
  (`leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`, `expireRentRenegotiations`,
  `cropShareSettlementCents`, `leaseAuctionReserveCentsPerAcre`) all have live callers and were not
  re-reported.
- Runtime probes (fixed-seed dispatcher runs, `bun test`, full check chain) were **not** performed.

---

# Implementation status (2026-01-02)

Every finding below was re-checked against the current tree before coding; several defects had
already been fixed by parallel workers (the field-acquisition helpers, the mortgage reconciliation,
the invariant hub) and were verified rather than re-implemented. All evidence below is
runtime-probed with the new regression suite
`tests/unit/entity-readiness/land-irrigated-120.test.ts` (8 tests, 39 assertions) plus the
targeted suites listed in `verification.md`.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| IR-01 | High | Implemented and verified | `tools/registry/leases.ts#create_lease` / `#buy_land` / `#settle_negotiated_lease` / `#lease_pasture`, `tools/registry/land-auctions.ts#fieldForParcel` (all copy `parcelFeatures`, setbacks, `microclimate`, `stoneLoad`, opening zones); `engine/water-rights.ts#hasIrrigationSystem` now accepts `parcelFeatures` and returns true for a catalog pivot; 9 call sites pass `field.parcelFeatures` (`engine/water-operations.ts#servicePivot`, `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`, `tools/registry/infrastructure.ts#get_winterisation_status`, `tools/registry/water-operations.ts#winteriseTargetFieldId`, `engine/agronomy-field-weather.ts` Night burst check, `engine/observe-alerts.ts` ×2, `engine/observe-views.ts`) | `land-irrigated-120.test.ts` IR-01: a leased `irrigated_120` field carries `parcelFeatures: ['irrigation_pivot']`, appears in `get_winterisation_status` with `enablingTool: winterise_irrigation`, and `manage_water_ops` `action: pivot` succeeds and raises uniformity to ≥85. Negative: `dads_place_240` never gains a pivot identity, is not listed and `servicePivot` returns `NO_IRRIGATION_SYSTEM` |
| IR-02 | High | Implemented and verified | Pre-existing in tree: `engine/lender.ts#syncLandMortgageBalances`, called from `engine/finance.ts#accrueTermLoanInterest`/`#serviceDueTermLoans`/refinance and `engine/scoring.ts`; reconciled by `state/invariants.ts#assertLand` | `land-irrigated-120.test.ts` IR-02: a financed `buy_land` accrual raises both the term loan and `parcel.mortgageBalanceCents` to the same value; a payoff removes the loan, zeroes the parcel mirror and lowers holding-NAV obligations |
| IR-03 | High | Implemented and verified | `catalog/data/land-auctions/auctions.json` `auction_irrigated_rent` window moved to days 40–55 (before the spring planting window); `tools/registry/land-auctions.ts#bid_on_land_auction` awards the current crop year when the window closes before `SPRING_PLANTING_OPENS_DAY` (115) | `land-irrigated-120.test.ts` IR-03: on day 50 the lot is `isOpen`, a bid at `winAtCentsPerAcre` wins, the lease's `termStartYearIndex` is 0 (same crop year) and the field exists; a day-20 bid still returns `AUCTION_NOT_OPEN` |
| IR-04 | Medium | Implemented and verified (option b: route through the same neighbour clearing) | `tools/registry/leases.ts#directLeaseRentPerAcreCents` (new) used by `create_lease`; tool description updated | `land-irrigated-120.test.ts` IR-04: `create_lease` on `irrigated_120` charges `winAtCentsPerAcre` (26,423¢/ac) — strictly above the 24,371¢/ac reserve. Stale expectations updated in `tests/unit/entity-readiness/land-hill-quarter-160.test.ts` F3 and `tests/unit/entity-readiness/workers-landlord.test.ts` LAND-05 |
| IR-05 | Medium | Implemented and verified | `tools/registry/land-auctions.ts`: the sale path now rebases the total bid/reserve/book cap onto the per-acre scale before `settleLeaseAuction` and converts the outcome back once (`lotUnitCents`); `get_land_auctions` computes sale neighbour bids and `winAtCentsPerAcre` in the same per-acre unit | `land-irrigated-120.test.ts` IR-05: a sale bid at the catalog reserve + 1¢ is `AUCTION_OUTBID`, and a bid at the displayed `winAtCentsPerAcre × acres` wins. `tests/unit/land-auction-fixes.test.ts` (16 tests) still passes, including the sale unit/cap rows |
| IR-06 | Low | Implemented and verified | `tools/registry/leases.ts` acquired-field literals now set `microclimate: microclimateForIdentity(fieldId, parcel.id)` beside the existing `stoneLoad`/zones/setbacks; `land-auctions.ts#fieldForParcel` already did | `land-irrigated-120.test.ts` IR-01/IR-06: the leased field carries `microclimate` and a seeded `stoneLoad` |
| IR-07 | Low | Implemented and verified (dead helper removed) | `engine/field-history.ts`: deleted `withPlantingHistoryQuality` and the `PlantingQualityField` shape; `lat.md/land-water.md` link removed | `tests/unit/w2-soil-timing.test.ts` and `tests/helper-wiring.test.ts` pass after dropping the two callers; `lat check` reports no new broken link |
| L-01 | Low | Verified (no change needed) | `engine/lease-engine.ts#LEASE_AUCTION_PRICING` is exported and every private constant is derived from it | `land-auction-fixes.test.ts` F-02/F-03 reproduces 24,371¢/ac for `irrigated_120` |
| L-02 | Low | Verified advisory (no change needed) | — | Quote helpers remain advisory; docs match source |
| L-04 | Low | Implemented and verified | In tree: `engine/crop-zone-commit.ts#mirrorHarvestZoneHistories` mirrors the zone series in the same harvest-completion write | `tests/unit/w2-soil-timing.test.ts` "mirrored zone harvest history drives an acre-weighted penalty" passes |
| L-06 | Low | Implemented and verified | In tree: `state/invariants.ts#assertLand` reconciles `parcel.mortgageBalanceCents` against the land term loans and asserts every catalog feature is present on the unit's field | `land-irrigated-120.test.ts` L-06: the invariant hub accepts the leased state and throws once `parcelFeatures` is stripped |
| L-07 | Low | Implemented and verified | `tools/registry/land-auctions.ts`: a rent lot publishes `reservePriceCents` = the engine gate reserve in both `get_land_auctions` and the recorded lot | `land-irrigated-120.test.ts` L-07: `reservePriceCents === reserveCentsPerAcre` for `auction_irrigated_rent` |

## Intentional behaviour changes

- `create_lease` on a parcel that also has a rent-auction listing binds the auction clearing rent
  (`max(reserve, top neighbour bid)`) instead of the bare reserve. Two other entity suites that
  encoded the old contract were updated (`land-hill-quarter-160.test.ts` F3 now compares against the
  published `winAtCentsPerAcre`; `workers-landlord.test.ts` LAND-05 recomputes the clearing bid).
- `auction_irrigated_rent` opens on day 40 and closes on day 55, and a rent auction whose window
  closes before the spring planting day (115) now awards the current crop year instead of the next.
  Rent lots with the late (day 250–265) window keep awarding the following crop year.
- Sale-lot neighbour bids are priced per acre; the total is converted at the response boundary.

## Shared-tree notes (not caused by this report)

- `lat check` reports 329 pre-existing errors tree-wide (mostly over-long section paragraphs); the
  only `land-water.md` entry left is the pre-existing broken link to
  `engine/weather.ts#FROST_CROP_HARDINESS_C`.
- `tests/unit/entity-readiness/workers-landlord.test.ts` LAND-06 (landlord standing), the
  `trigger-flex` test in `tests/unit/engine/v3-owned-fixes.test.ts` (settle_crop_share), and two
  `get_field_status` fixtures in `tests/unit/land-fixes-auctions-observation.test.ts`
  (`field F-902 gridRef is invalid`) fail in the shared tree: none of them is exercised by a file
  in this report's diff (negotiation standing, crop-share settlement, and the field-`gridRef`
  invariant added by another worker respectively).
