# Core plan 20 - Land, water rights and irrigation

> **Bundle:** digest C47 - 17 audits (10 land entities, 7 water entities).
> **Evidence:** 83 findings - C1 H5 M27 L50. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/05-infrastructure-power-automation.md`, `core_proposals/01-settlement-and-credit.md`, plans 04 (crops), 06 (finance), 11 (spatial), 19 (testing).
> **CORE_BACKLOG modules in scope:** water-values, water-rights, program-terms, finance-rates, catalog-entities, leases, scoring, crop-completion, agronomy, infrastructure-assets, flower-florist.

## 1. Why this bundle

Land and water are the two long-lived resources the whole farm rests on. The
audits show three recurring problems: **catalog parcel identity is not carried
onto acquired fields** (so water features, program eligibility and setbacks
silently vanish), **water source identity is not persisted on the right** (so the
surface drought cutoff cannot be applied), and **NAV bucket assembly is
hand-maintained per asset class** (so mortgages are stale and tile/pivot capital
is missing). The chunk also repeats the land-enterprise money mint, which is the
same defect as the conservation-easement Critical in plan 17.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| Land | 10 | C1 H? | conservation-easement (5, the only Critical), dads-place-240 |
| Water | 7 | | water-right-acquisition, irrigation-window-and-energy |

Real duplicates merged in the digest: parcel features (`IR-01/RB-01/CR-04/HP-05`), winterisation filter (`FW-01/TD-02`), drought cut (`RS-01/WRA-03/IEW-01`), implicit well (`DW-01/RS-02/WRA-04`), lease docs, advisory docs.

## 3. Shared root causes

1. **Catalog parcel vs field record identity split** - features, setbacks and source live only on the catalog parcel.
2. **Water source identity is not persisted on the right** - drought cut, implicit mint and energy all assume one generic source.
3. **Display authority vs gate authority** - published rent/engine quotes vs reserve; soil premium across reads.
4. **NAV bucket assembly is hand-maintained per asset class** - receivable double count, stale mortgage, missing tile/pivot.
5. **Zone settlement is a parallel re-implementation.**
6. **Documentation is not derived from source.**

## 4. Work packages

### WP-LW01 Land-enterprise lifecycle: payment, NAV and standing crop (P0)
- **Problem:** Cash is posted at enrollment (prorated) while termination claws back only 20% and deletes the enrollment and field flags, so the same field/year re-enrolls and nets 0.8× the annual payment per cycle; the same payment is also added to NAV as a receivable; `paymentDueDay` is never honoured; enrollment does not refuse a field with a standing crop; partial enrollment does not commit the field against planting.
- **Evidence:** `conservation-easement#CE-01`..`#CE-04`, `hunting-lease-easement#F67-01`..`#F67-04`.
- **Files:** `land-enterprises.ts#enrollLandEnterprise`, `#terminateLandEnterprise`, `#landEnterpriseNavCents`, `#sweepExpiredLandEnterprises`, `scoring.ts` land-enterprise NAV bucket, `registry/land-enterprises.ts`, `registry-work-order-planting.ts` (624-632).
- **Change:** Keep a durable terminated-enrollment marker keyed `fieldId:yearIndex` (or claw back the full payment in a cooling window) and refuse re-enrollment with a specific code; drop the NAV receivable for paid enrollments or defer cash to `paymentDueDay`; refuse enrollment with an active stand; gate planting on `croppingAcresForLandEnterprise(field) > 0`.
- **Acceptance:** enroll → terminate → re-enroll is refused with a specific code and no second payment while next-year enrollment pays once; NAV minus the land-enterprise bucket reconciles to cash + assets; a field with a growing stand is refused with an enabling tool and unchanged cash; a partially enrolled field refuses planting on enrolled acres with a named reason.
- **Coordination:** the identical mint is planned in plan 17 WP-S06 - **one owner**, do not fix twice.

### WP-LW02 Surface drought cut on a held water right (P1)
- **Problem:** `waterSourceDroughtAvailability` gates only selection, purchase and status; `wellCapacityMm` applies the generic `1 - 0.25*severity` cut to every right in feasibility and settlement, so a held surface right keeps 75% capacity at severity 1 where the catalog declares zero.
- **Evidence:** `river-surface-right#RS-01`, `water-right-acquisition#WRA-03`, `irrigation-window-and-energy#IEW-01`.
- **Files:** `water-rights.ts#wellCapacityMm`, `#checkIrrigationFeasibility`, `#applyIrrigateCompletion`, `catalog/water.ts#waterSourceDroughtAvailability`.
- **Change:** Persist the source type (or an availability factor) on the right and scale deliverable capacity by `waterSourceDroughtAvailability` in both feasibility and settlement; keep the well curve for groundwater.
- **Acceptance:** at severity 1 a surface right delivers zero or refuses, matching `get_water_status`, while a well right delivers 75%; at severity 0 both deliver full capacity and the energy ledger is unchanged.

### WP-LW03 Acquired fields carry parcel features (P1)
- **Problem:** `buy_land` and `fieldForParcel` create fields without `parcelFeatures` (and opening-field setbacks/microclimate), while water-operations, observe-alerts and water-rights consumers read `field.parcelFeatures` - so a bought pivot or river-bottom field looks like dryland or loses its flood setback.
- **Evidence:** `irrigated-120#IR-01`, `river-bottom-80#RB-01`, `crp-ready-strip-35#CR-04`, `home-place-40#HP-05`.
- **Files:** `registry/leases.ts#buy_land`, `registry/land-auctions.ts#fieldForParcel`, `scenario.ts` opening field, consumers `water-operations.ts`, `observe-alerts.ts`, `water-rights.ts`.
- **Change:** Set `parcelFeatures: [...parcel.features]` plus the same setback/microclimate defaults in both acquisition paths, or make every consumer resolve the catalog parcel by `field.parcelId` before falling back.
- **Acceptance:** a bought irrigated_120 field reports the pivot, winterises and completes an irrigation pass; a bought river-bottom field reports `distanceToWaterM: 8` and the flood advisory; a parcel with no pivot stays blocked with `NO_IRRIGATION_SYSTEM`.
- **Coordination:** overlaps plan 15 WP-Z21 (`buy_land` creates a partial field) - one owner for the acquisition pipeline.

### WP-LW04 Zoned crop path parity for land/water gates (P1)
- **Problem:** `plantZone` passes `soilClassMultiplier: 1`; `advanceAllZones` runs without quality inputs and with field-level weather for every zone; the zoned flower harvest never calls `flowerCoolingGate`; zone soil writes never roll up through the dead `rollupSoilWeighted`; zone spray state and planter parity are unwritten or unenforced.
- **Evidence:** `flower-field-zones#FFZ-01`, `#FFZ-02`, `field-zones#FZ-01`, `#FZ-02`.
- **Files:** `crop-zones.ts#plantZone`, `#replantZone`, `#advanceZoneTick`, `#zoneStandPlanterParity`, `#harvestZone`, `crop-zone-commit.ts#applyZoneDECommit`, `agronomy.ts` (`advanceAllZones`), `field-zones.ts#rollupSoilWeighted`, `scoring.ts#environmentalQualityBreakdown`.
- **Change:** Pass `soilClassYieldMultiplier` and per-zone quality/weather inputs into the zone commit/advance; call `flowerCoolingGate(state)` in the zoned flower harvest branch; roll zone soils into field soil at a defined seam; write `zoneSpray` or delete it; share one helper with the whole-field path.
- **Acceptance:** the same field planted whole or in zones has the same class-adjusted potential; a zoned flower cut without a serviceable cooler is queued `COOLING_REQUIRED` with no lot and an intact stand; after watering one zone the field soil and NAV bucket move once.
- **Coordination:** this is a facet of the master parity fix in plan 04 WP-C01 - **route it there**; this doc only records the land/water specifics.

### WP-LW05 Parcel purchase and mortgage authorities (P1)
- **Problem:** Sale-lot wins are cash-only while `buy_land` finances; `parcel.mortgageBalanceCents` is written once at purchase while interest accrues nightly on the term loan, so NAV understates liabilities (~9.67M¢ in year one); cost basis prefers catalog list price over the recorded purchase basis; the starting-lease buyout borrows the cheapest parcel's minimum; ownership is economically out of reach inside 365 days at opening liquidity.
- **Evidence:** `dads-place-240#DP-01`, `#DP-03`, `#DP-06`, `home-place-40#HP-01`.
- **Files:** `registry/land-auctions.ts#bid_on_land_auction`, `registry/leases.ts#buy_land`, `#sell_land`, `#startingLeaseBuyoutPricePerAcreCents`, `parcel-transfers.ts#parcelMinimumDownPaymentCents`, `#parcelCostBasisCents`, `finance.ts#accrueTermLoanInterest`, `scoring.ts#computeNav`.
- **Change:** Accept a `financed`/`amountCents` pair on sale-lot wins and route through `parcelMinimumDownPaymentCents` + `landMortgageLoanId`; derive NAV obligations from `landMortgageLoans(state, parcelId)` (or write interest back nightly) with one authority; prefer recorded `marketValueCents`/basis; derive the starting buyout from its own rent/soil; decide whether ownership should be financed, gated, or offered as a rent lot.
- **Acceptance:** a financed sale-lot win books land at cash paid and one term loan without minting NAV while an unaffordable bid still returns `INSUFFICIENT_FUNDS` with no mutation; after k nights NAV obligations equal loan balances + principal and a payoff leaves no residual; a discounted parcel sold reports the true gain; buy-then-sell does not mint.

### WP-LW06 Implicit free farmstead well/right (P1)
- **Problem:** `ensureFieldWater` mints `WR-<fieldId>`/`WELL-<fieldId>` (25 ML, 3,000 LPM, no ledger posting) on home_yard/irrigation_pivot parcels, and the feasibility gate commits that normalized state even if the order is cancelled. Catalog sources (150 LPM domestic, 420 LPM river) are never the default, so buying them after first use is a capacity downgrade.
- **Evidence:** `domestic-well#DW-01`, `river-surface-right#RS-02`, `water-right-acquisition#WRA-04`, `pivot-irrigation-field-seam#SEAM-01`.
- **Files:** `water-rights.ts#ensureFieldWater`, `#defaultRight`, `#defaultWell`, `registry/water.ts#parityWellCapacityLpm`, `field-work-irrigation-gates.ts#assertIrrigationOrderGates`.
- **Change:** Seed the implicit right/well from the parcel's catalog source (domestic for home_yard, surface for irrigation_pivot) and cap stock water, or require `buy_water_right` above stock flow; make the gate pure or name the commit in the tool result.
- **Acceptance:** `home_place_40` status before irrigation shows a `WR-F-001` right at 138 LPM with the domestic tariff and buying `domestic_well` never downgrades; a pivot parcel opens with the river source; a featureless parcel still needs a purchased right; a cancelled order leaves `water` byte-identical.

### WP-LW07 Winterisation alerts filter dryland (P2)
- **Problem:** `winterisationStatus` marks every field overdue after day 280 without a current-year stamp; the alert and observation `dueCount` never filter `hasIrrigationSystem`, so dryland fields emit a high-severity burst-pipe alert whose enabling tool refuses `NO_IRRIGATION_SYSTEM`.
- **Evidence:** `frost-and-winterisation#FW-01`, `tile-drainage-system#TD-02`.
- **Files:** `observe-alerts.ts#environmentalReadinessAlerts`, `observe-views.ts` dueCount, contrast `infrastructure.ts` filter.
- **Change:** Guard both call sites with `hasIrrigationSystem(...)` before `winterisationStatus`.
- **Acceptance:** an irrigated field past day 280 with no stamp produces the alert and dueCount; a dryland field produces neither.

### WP-LW08 Auction lot reserve authority (P2)
- **Problem:** Lot responses spread the catalog rent or the rent-capitalisation engine quote beside the real gate, and sale-lot settlement results (totals) are spread unchanged into `*CentsPerAcre` fields; preview and bid response disagree for the same lot.
- **Evidence:** `hill-quarter-160#HQ-01`, `home-place-40#HP-02`, `river-bottom-80#RB-02`, `dads-place-240#DP-04`.
- **Files:** `registry/land-auctions.ts#get_land_auctions`, `#bid_on_land_auction`, `lease-engine.ts#leaseAuctionReserveCentsPerAcre`, `#settleLeaseAuction`, `#LeaseAuctionResult`.
- **Change:** Expose one `authoritativeReserveCentsPerAcre` per lot; label catalog rent and engine quote advisory ("rent-basis only") or omit them for sale lots; normalize sale-lot settlement to per-acre before publishing (or rename fields).
- **Acceptance:** displayed rent equals the minimum accepted bid and a bid between catalog rent and engine reserve is refused showing the engine number; every sale-lot `*CentsPerAcre` × acres equals its total and preview matches bid; rent lots keep today's numbers.

### WP-LW09 Installed drainage and pivot capital in NAV (P2)
- **Problem:** `computeDetailedNav` structures iterates `state.structures` only; `field.drainage` tile capital and a parcel-feature pivot with no machinery record are never priced although they keep working and create winterisation/burst exposure.
- **Evidence:** `tile-drainage-system#TD-01`, `pivot-irrigation-field-seam#SEAM-03`.
- **Files:** `scoring.ts#computeDetailedNav`, `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `registry/field-work.ts#install_tile`, `registry/infrastructure.ts#repair_tile`, `water-operations.ts#servicePivot`.
- **Change:** Add `tileDrainageNavValueCents(state)` (acres × install cost × condition × drainage ratio) and a pivot equipment value when the feature exists without a machine; or expense explicitly and disclose `assetNav: false`.
- **Acceptance:** installing 10 acres drops NAV by cash only and the tile basis appears in the structures breakdown; a blowout lowers tile NAV but not below zero and repair restores it; a pivot machine is counted once.

### WP-LW10 Water-right purchase: replacement, capacity and expiry (P2)
- **Problem:** `acquireWaterRight` filters the same-id right/well and writes fresh records with `usedMl: 0`; `buy_water_right` has no active-right guard, no replacement disclosure, and lets a lower-capacity source replace a higher one by default; the rights projection never publishes acres, annual limit or expiry.
- **Evidence:** `water-right-acquisition#WRA-01`, `#WRA-02`, `domestic-well#DW-02`.
- **Files:** `water-rights.ts#acquireWaterRight`, `#fieldWaterBudgetView`, `registry/water.ts#buy_water_right`.
- **Change:** Refuse a purchase while an unexpired right is active (or carry `usedMl` and return `replacedRightId`/`priorUsedMl`); refuse capacity regression unless `allowCapacityRegression: true`; publish `acres`, `annualLimitMl`, `expiresYearIndex`, `priorityYear` and an expiry deadline alert.
- **Acceptance:** a second same-year purchase is refused or reports carried usage and no capacity/tariff change is silent; `get_water_status` shows expiry before it bites and a near-term deadline alert fires; a first purchase is unchanged.

### WP-LW11 Soil-class premium one authority (P2)
- **Problem:** B+ and B both map to loam and the NAV soil factor reads only nutrient ratios, so a fresh B+ parcel books ~-847,158¢ of write-down; C-class effects (yield, rent, NAV, erosion) surface separately with no single explanation.
- **Evidence:** `dads-place-240#DP-02`, `hill-quarter-160#HQ-02`.
- **Files:** `registry/leases.ts#soilTextureForClass`, `registry/land-auctions.ts#soilTextureForClass`, `scoring.ts#environmentalQualityBreakdown`, `#SOIL_QUALITY_CENTS_PER_ACRE`, `soil-grading.ts#SOIL_CLASS_YIELD_MULT`, `lease-engine.ts#LEASE_AUCTION_PRICING`.
- **Change:** Seed class-aware nutrient/OM baselines for catalog acquisitions (or add a `soilClass` term to the soil-quality factor) with one class-premium authority; add a status note naming the class's yield/rent/NAV treatment.
- **Acceptance:** a B+ field shows a better nutrient prior (smaller write-down) than B and A+ better still, while C is unchanged or worse and an absent-soil field stays neutral; field status names the C-class effects.

### WP-LW12 Rotation penalty applied twice (P2)
- **Problem:** `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor` both derive from the same merged harvest history and multiply (0.94 × 0.96 = 0.902 for a second corn season); `rotationAcceptance`'s strict policy is never passed, so `ROTATION_REJECTED` is dead.
- **Evidence:** `field-rotation-history#FH-01`, `#FH-04`.
- **Files:** `agronomy.ts` rotation quality, `crop-quality.ts#refinedRotationQualityFactor`, `field-history.ts#rotationAcceptance`, `registry-work-order-planting.ts`.
- **Change:** Give each factor a disjoint job (interval/pathogen vs weed pressure) or collapse to one and publish the product if layering is intended; pass a configured policy at planting or remove the strict branch and document warn-only.
- **Acceptance:** the realized rotation factor equals the documented composition and a first-season crop is exactly 1.0 in both authorities; under a strict config back-to-back potato is refused with `ROTATION_REJECTED` and no state change.
- **Coordination:** overlaps plan 04 WP-C10 and plan 18 WP-SC04 - one owner for the rotation factor.

### WP-LW13 Parcel features imply mechanics that do not exist (P2)
- **Problem:** `flood_risk` only changes setback distance and messaging; `irrigation_pivot` implies a water right but not the physical pivot machine - an agent cannot infer the real requirement from state.
- **Evidence:** `river-bottom-80#RB-03`, `irrigated-120#IR-03`.
- **Files:** `scenario.ts#parcelSetbackDistances`, `registry/observability.ts` flood advisory, `water-rights.ts#parcelSupportsIrrigation`, `machinery-system.ts` pivot guard.
- **Change:** If flood risk is meant to be real, key a flood-exposure multiplier into the weather/flood driver and publish it; add a guide/status note that both the water right (feature) and the pivot machine are required, or make the feature imply the machine.
- **Acceptance:** on equal weather the flood-risk parcel waterlogs more often than a non-flagged one while a non-flagged parcel is unchanged; an agent is told the pivot machine is required before irrigating.

### WP-LW14 Frost guard semantics and arm ids (P2)
- **Problem:** The guard survival factor is applied whenever a guard was stamped the previous night, even if the night was warm and no frost gate applied; two inline copies of the previous-night comparison can diverge from `frostGuardActiveOn`; `FrostArmRecord.id` omits the target day, so two arms on one day/field collide and resolve early.
- **Evidence:** `frost-and-winterisation#FW-02`..`#FW-04`.
- **Files:** `agronomy.ts` guardedLastNight, `crop-kill-gates.ts#evaluateCropKillGates`, `water-rights.ts#frostGuardActiveOn`, `water-operations.ts` `FrostArmRecord`.
- **Change:** Apply the survival factor only when a frost gate is active; call `frostGuardActiveOn` in both passes; include the target day and a sequence in the arm id.
- **Acceptance:** a warm night after arming leaves survival 1 and no thermal cut while a hard-frost night applies 0.85/0.70 and does not kill; two arms with targets 105 and 110 resolve independently; re-arming the same target returns `ALREADY_CONTAINED`.
- **Coordination:** overlaps plan 16 WP-EN04 - one owner for the frost chain.

### WP-LW15 Burst and winterisation notices and fees (P2)
- **Problem:** The `BURST_PIPE` notice claims an emergency repair was posted when only the 65,000¢ bill posted, and the field stays blocked up to 21 days with no `enablingTool` or burst alert; the 6,000¢ winterisation fee posts at order activation and is neither refunded on cancel nor tied to the stamp.
- **Evidence:** `frost-and-winterisation#FW-06`, `#FW-09`.
- **Files:** `agronomy-field-weather.ts` burst notice, `water-operations.ts#waterOpsAlerts`, `registry-work-orders.ts` winterise fee/stamp, `registry/scheduler.ts` cancel.
- **Change:** Reword the notice, add `enablingTool: repair_burst_pipe` and failed-asset data, emit a burst alert while active; post the winterisation fee on completion (or refund on cancel), once per crop year.
- **Acceptance:** a burst alert names `repair_burst_pipe` and clears on repair; queue+complete posts the fee once with the stamp; queue+cancel leaves no fee (or refunds) and no stamp.

### WP-LW16 Irrigation gates and settlement reasons (P2)
- **Problem:** An unknown field on the frost action reaches eligibility as undefined and returns `CROP_NOT_FROST_TENDER`; an expired right makes `ensureFieldWater` return undefined so order time says `NO_WATER_RIGHT`; settlement never re-checks right acreage; `buy_water_right` validates then discards `acres`.
- **Evidence:** `frost-and-winterisation#FW-07`, `#FW-08`, `#WF-01`, `pivot-irrigation-field-seam#SEAM-02`.
- **Files:** `registry/water-operations.ts` frost action, `water-rights.ts#checkIrrigationFeasibility`, `#applyIrrigateCompletion`, `registry/water.ts#buy_water_right`.
- **Change:** Return `UNKNOWN_FIELD` before eligibility; add `WATER_RIGHT_EXPIRED` when a held right is expired; re-check acreage at settlement (`WATER_RIGHT_ACREAGE_EXCEEDED` or clamp); honour `acres` or reject it explicitly.
- **Acceptance:** an unknown id returns `UNKNOWN_FIELD` while a known bare field returns `CROP_NOT_FROST_TENDER`; an expired right returns `WATER_RIGHT_EXPIRED` while no right returns `NO_WATER_RIGHT`; replacing with a 1-acre right rejects with no soil water.

### WP-LW17 Irrigation energy tariff calibration (P2)
- **Problem:** At 1.8/0.9 kWh/ML and 12/11 ¢/kWh with 0.65 efficiency, settled energy is ~33¢/ML (well) and ~15¢/ML (surface) - fractions of a cent per acre-mm, with estimate/low provenance.
- **Evidence:** `irrigation-window-and-energy#IEW-02`, `river-surface-right#RS-03`.
- **Files:** `catalog/data/water/water.json` energy rows, `water-rights.ts#irrigationEnergyKwh`, `#DEFAULT_PUMP_EFFICIENCY`.
- **Change:** Recalibrate against a pumping-head curve or annotate the low-confidence basis; keep the tariff lookup and integer-cent posting.
- **Acceptance:** a published kWh/ML figure is reproducible from head and flow while the tariff lookup and posting are unchanged.

### WP-LW18 Tile drainage inspection stamps and obligations (P2)
- **Problem:** `lastTileInspectionDay/Year` are written once and never read (no inspection action); the annual drainage maintenance posts unconditionally instead of through the shared uncovered-obligation path; `install_tile` validates a design band but installs only the 15/1.1/12 default while echoing the keys as ignored.
- **Evidence:** `tile-drainage-system#TD-03`..`#TD-05`.
- **Files:** `tile-drainage.ts`, `crop-interventions.ts`, `automation.ts#advanceDrainageNight`, `registry/field-work.ts#install_tile`.
- **Change:** Publish `lastTileInspection` and add an inspection action (or remove the fields); use the shared obligation helper or cap the debit and record the remainder; accept and validate design keys through `validateTileSystem` or reject them.
- **Acceptance:** repair publishes a stamp and no repair shows absent (not a fabricated date); zero cash records a payable with cash unchanged; `spacingM: 10` installs 10 m while `spacingM: 2` is rejected.
- **Coordination:** overlaps plan 16 WP-EN10 and plan 14 WP-Q20 - the obligation helper has one owner.

### WP-LW19 Documentation caller-list sweep for land/water helpers (P2)
- **Problem:** Prompt notes and lat.md were not updated as readers gained callers: `fieldWaterBudgetView` and `frostGuardActiveOn` are live (only `waterStressFactor` is advisory), `crpEnrollmentEffects` has a response caller but no settlement caller, CRP now pays cash, and test-only/display helpers are presented as settlement authorities; lease docs cite private aliases and call advisory quotes dead.
- **Evidence:** `domestic-well#DW-03`, `crp-ready-strip-35#CR-02`, `#CR-05`, `field-rotation-history#FH-02`, `field-zones#FZ-05`, `home-place-40#HP-03`, `hill-quarter-160#HQ-04`, `irrigated-120#IR-04`.
- **Files:** `lat.md/*`, `observability.ts`, `water-operations.ts`, `yield.ts#waterStressFactor`, `transfers-night.ts#crpRentalNight`, `field-history.ts`, `field-zones.ts`, `frostHarvestGateForField`, `registry/leases.ts`, `lease-engine.ts`.
- **Change:** One docs sweep updating caller lists to match grep, naming the live authorities and marking the rest as readout/test utilities; correct the stale CRP read-only caveat; cite `LEASE_AUCTION_PRICING`.
- **Acceptance:** each doc's caller list matches grep and a test asserts the live symbols; no code behaviour changes.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Land ownership | WP-LW01, WP-LW05, WP-LW08, WP-LW11 | Land enterprise, purchase/mortgage, auction, soil class |
| B - Water rights | WP-LW02, WP-LW06, WP-LW10, WP-LW16, WP-LW17 | Source identity, implicit right, purchase, gates, energy |
| C - Field identity | WP-LW03, WP-LW04, WP-LW07, WP-LW09, WP-LW13 | Parcel features, zoned parity, winterisation, NAV, implied mechanics |
| D - Frost/drainage | WP-LW12, WP-LW14, WP-LW15, WP-LW18 | Rotation, frost guard, burst fees, tile |
| E - Docs | WP-LW19 | Documentation only |

## 6. Coordination and deferral notes

- **Heavy overlap with the other session's core backlog** (water-rights, leases, finance, scoring, crop-completion). Check `LEDGER.json` and `git status`; **defer contended WPs to the back of your queue** (see `00-coordination-and-deferral-protocol.md`).
- WP-LW01 duplicates plan 17 WP-S06 and WP-LW04 duplicates plan 04 WP-C01 - route, do not re-implement.
- Owner decisions: dads-place ownership feasible vs gated vs rent lot; `flood_risk` and per-zone weather implement vs document; easement payment model (upfront vs paymentDueDay).

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
