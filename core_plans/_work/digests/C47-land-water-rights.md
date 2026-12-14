# Digest C47 - land-water-rights
Scope: 17 audits (entity-readiness land 10, water 7). Severity totals: C1 H5 M27 L50 I0.
Audits digested: conservation-easement, crp-ready-strip-35, dads-place-240, field-rotation-history, field-zones, flower-field-zones, hill-quarter-160, home-place-40, irrigated-120, river-bottom-80, domestic-well, frost-and-winterisation, irrigation-window-and-energy, pivot-irrigation-field-seam, river-surface-right, tile-drainage-system, water-right-acquisition

## Clusters
### K1. Easement enrollment lifecycle mints payment, double counts NAV and ignores its payment day (Critical, High, Medium; 4 findings across 1 audit)
- Root cause: Cash is posted at enrollment (prorated), termination claws back only 20% and deletes the enrollment plus field flags, so the same field/year can re-enroll and net 0.8x annual payment per cycle; the same payment is also added to NAV as a receivable, and paymentDueDay is never honoured. Enrollment also does not refuse a field with a standing crop.
- Modules/files: land-enterprises.ts#enrollLandEnterprise, #terminateLandEnterprise, #landEnterpriseNavCents; scoring.ts (land-enterprise NAV bucket); registry/land-enterprises.ts
- Representative findings: `conservation-easement#CE-01` - enroll/terminate/re-enroll mints 80% of the annual payment per cycle; `conservation-easement#CE-02` - NAV double counts the easement payment; `conservation-easement#CE-03` - the documented payment day is never honoured; `conservation-easement#CE-04` - enrollment does not refuse a field with a standing crop
- Fix sketch: keep a durable terminated-enrollment row/marker keyed `fieldId:yearIndex` (or claw back the full payment in a cooling window) and refuse re-enrollment with a specific code; drop the NAV receivable for paid enrollments or defer cash to paymentDueDay; refuse enrollment with an active stand; make ledger, NAV and published bands agree on one payment model.
- Acceptance: enroll, terminate, re-enroll is refused with a specific code and no second payment while next-year enrollment pays once; NAV minus the land-enterprise bucket reconciles to cash + assets; a field with a growing stand is refused with an enabling tool and unchanged cash.
- Priority: P0 - repeatable money minting plus a phantom NAV bucket on the chunk's only Critical.

### K2. Surface drought cut is not enforced on an already-held water right (High, Medium; 3 findings across 3 audits)
- Root cause: `waterSourceDroughtAvailability` gates selection, purchase and status only; `wellCapacityMm` applies the generic 1-0.25*severity cut to every right in feasibility and settlement, so a held surface right keeps 75% capacity at severity 1 where the catalog declares zero.
- Modules/files: water-rights.ts#wellCapacityMm, #checkIrrigationFeasibility, #applyIrrigateCompletion; catalog/water.ts#waterSourceDroughtAvailability
- Representative findings: `river-surface-right#RS-01` - surface drought cutoff is not applied to an already-held right; `water-right-acquisition#WRA-03` - surface drought cutoff is not applied at feasibility or settlement; `irrigation-window-and-energy#IEW-01` - source-specific drought cut does not reach the irrigation decision
- Fix sketch: persist the source type (or an availability factor) on the right and scale deliverable capacity by `waterSourceDroughtAvailability` in both feasibility and settlement; keep the well curve for groundwater.
- Acceptance: at severity 1 a surface right delivers zero or refuses, matching `get_water_status`, while a well right delivers 75%; at severity 0 both deliver full capacity and the energy ledger is unchanged.
- Priority: P1 - High; the right's defining constraint is bypassed exactly where water is allocated.

### K3. Acquired fields drop parcel features, breaking field-side water identity (High, Medium, Low; 4 findings across 4 audits)
- Root cause: `buy_land` and `fieldForParcel` create fields without `parcelFeatures` (and opening-field setbacks/microclimate), while water-operations, observe-alerts and water-rights consumers read `field.parcelFeatures`; a bought pivot or river-bottom field therefore looks like dryland or loses its flood setback.
- Modules/files: registry/leases.ts#buy_land; registry/land-auctions.ts#fieldForParcel; scenario.ts (opening field); consumers water-operations.ts, observe-alerts.ts, water-rights.ts
- Representative findings: `irrigated-120#IR-01` - acquired fields lose `irrigation_pivot`, breaking field-side water identity; `river-bottom-80#RB-01` - parcel features are not carried onto acquired fields; `crp-ready-strip-35#CR-04` - acquired fields do not carry `program_eligible`; `home-place-40#HP-05` - newly acquired fields do not carry parcel features
- Fix sketch: set `parcelFeatures: [...parcel.features]` plus the same setback/microclimate defaults in both acquisition paths, or make every consumer resolve the catalog parcel by `field.parcelId` before falling back.
- Acceptance: a bought irrigated_120 field reports the pivot, winterises and completes an irrigation pass; a bought river-bottom field reports `distanceToWaterM: 8` and the flood advisory; a parcel with no pivot stays blocked with `NO_IRRIGATION_SYSTEM`.
- Priority: P1 - High; one-line fix repeated in four audits that silently disables water rights.

### K4. Zoned crop paths re-implement the whole-field contract and miss gates and inputs (High, Medium; 8 findings across 2 audits)
- Root cause: `plantZone` passes `soilClassMultiplier: 1`; `advanceAllZones` runs without quality inputs (defaulting every quality channel to 1) and with field-level weather for every zone; the zoned flower harvest never calls `flowerCoolingGate`; zone soil writes never roll up through the dead `rollupSoilWeighted`; zone spray state and planter parity are unwritten or unenforced.
- Modules/files: crop-zones.ts#plantZone/#replantZone/#advanceZoneTick/#zoneStandPlanterParity/#harvestZone; crop-zone-commit.ts#applyZoneDECommit; agronomy.ts (advanceAllZones); field-zones.ts#rollupSoilWeighted; scoring.ts#environmentalQualityBreakdown
- Representative findings: `flower-field-zones#FFZ-01` - zoned flower cut bypasses the flower-cooler gate; `field-zones#FZ-01` - zone planting ignores the field's soil-class yield ceiling; `flower-field-zones#FFZ-02` - zoned stand advancement omits the quality bundle; `field-zones#FZ-02` - per-zone soil truth never rolls up to the field soil or NAV
- Fix sketch: pass `soilClassYieldMultiplier` and per-zone quality/weather inputs into the zone commit/advance, call `flowerCoolingGate(state)` in the zoned flower harvest branch, roll zone soils into field soil at a defined seam, write `zoneSpray` or delete it, and share one helper with the whole-field path.
- Acceptance: the same field planted whole or in zones has the same class-adjusted potential; a zoned flower cut without a serviceable cooler is queued `COOLING_REQUIRED` with no lot and an intact stand; after watering one zone the field soil and NAV bucket move once.
- Priority: P1 - High; two parallel settlement implementations diverge on physical gates.

### K5. Parcel purchase and mortgage path has four inconsistent authorities (High, Medium, Low; 4 findings across 2 audits)
- Root cause: Sale-lot wins are cash-only while `buy_land` finances; `parcel.mortgageBalanceCents` is written once at purchase while interest accrues nightly on the term loan, so NAV understates liabilities; cost basis prefers catalog list price over the recorded purchase basis; the starting-lease buyout borrows the cheapest parcel's minimum.
- Modules/files: registry/land-auctions.ts#bid_on_land_auction; registry/leases.ts#buy_land, #sell_land, #startingLeaseBuyoutPricePerAcreCents; parcel-transfers.ts#parcelMinimumDownPaymentCents, #parcelCostBasisCents; finance.ts#accrueTermLoanInterest; scoring.ts#computeNav
- Representative findings: `dads-place-240#DP-03` - mortgage obligation is a stale snapshot and capitalized interest is invisible to NAV; `dads-place-240#DP-01` - ownership is economically out of reach inside a 365-day season; `home-place-40#HP-01` - starting-lease buyout priced from another parcel's minimum; `dads-place-240#DP-06` - cost basis prefers catalog list price over the recorded purchase basis
- Fix sketch: accept a `financed`/`amountCents` pair on sale-lot wins and route through `parcelMinimumDownPaymentCents` + `landMortgageLoanId`; derive NAV obligations from `landMortgageLoans(state, parcelId)` (or write interest back nightly) with one authority; prefer recorded `marketValueCents`/basis; derive the starting buyout from its own rent/soil.
- Acceptance: a financed sale-lot win books land at cash paid and one term loan without minting NAV, while an unaffordable bid still returns `INSUFFICIENT_FUNDS` with no mutation; after k nights NAV obligations equal loan balances + principal and a payoff leaves no residual; a discounted parcel sold reports the true gain; the home buyout is stable and buy-then-sell does not mint.
- Priority: P1 - High; NAV is wrong by roughly 9.67M cents in year one on the only large land purchase.

### K6. Implicit free farmstead well/right bypasses acquisition and outclasses catalog sources (Medium, Low; 4 findings across 4 audits)
- Root cause: `ensureFieldWater` mints `WR-<fieldId>`/`WELL-<fieldId>` (25 ML, 3,000 LPM, no ledger posting) on home_yard/irrigation_pivot parcels, and the feasibility gate commits that normalized state even if the order is cancelled. Catalog sources (150 LPM domestic, 420 LPM river) are never the default, so buying them after first use is a capacity downgrade.
- Modules/files: water-rights.ts#ensureFieldWater, #defaultRight, #defaultWell; registry/water.ts#parityWellCapacityLpm; field-work-irrigation-gates.ts#assertIrrigationOrderGates
- Representative findings: `domestic-well#DW-01` - a free implicit well bypasses the domestic well and outclasses it; `river-surface-right#RS-02` - a free implicit well bypasses the surface right; `water-right-acquisition#WRA-04` - implicit free well bypasses acquisition; `pivot-irrigation-field-seam#SEAM-01` - feasibility gate commits normalized water state
- Fix sketch: seed the implicit right/well from the parcel's catalog source (domestic for home_yard, surface for irrigation_pivot) and cap stock water, or require `buy_water_right` above stock flow; make the gate pure or name the commit in the tool result.
- Acceptance: home_place_40 status before irrigation shows a `WR-F-001` right at 138 LPM with the domestic tariff and buying `domestic_well` never downgrades; a pivot parcel opens with the river source; a featureless parcel still needs a purchased right; a cancelled order leaves `water` byte-identical.
- Priority: P1 - invalidates every water purchase decision even though each finding is Medium.

### K7. Winterisation readiness and dueCount include dryland fields (Medium; 2 findings across 2 audits)
- Root cause: `winterisationStatus` marks every field overdue after day 280 without a current-year stamp; the alert and the observation `dueCount` never filter `hasIrrigationSystem`, so dryland fields emit a high-severity burst-pipe alert whose enabling tool refuses `NO_IRRIGATION_SYSTEM`.
- Modules/files: observe-alerts.ts#environmentalReadinessAlerts (winterisation block), observe-views.ts (dueCount), contrast infrastructure.ts filter
- Representative findings: `frost-and-winterisation#FW-01` - winterisation alert and observation count include dryland fields; `tile-drainage-system#TD-02` - winterisation alert fires on dryland fields
- Fix sketch: guard both call sites with `hasIrrigationSystem(...)` before `winterisationStatus`.
- Acceptance: irrigated field past day 280 with no stamp produces the alert and dueCount; dryland field past day 280 produces neither.
- Priority: P2 - daily false hazard and agent friction, no money.

### K8. Auction lots publish a rent/engine reserve (and totals under per-acre names) that is not the bid gate (Medium, Low; 7 findings across 6 audits)
- Root cause: Lot responses spread the catalog rent or the rent-capitalisation engine quote beside the real gate, and sale-lot settlement results (totals) are spread unchanged into `*CentsPerAcre` fields; preview and bid response disagree for the same lot.
- Modules/files: registry/land-auctions.ts#get_land_auctions, #bid_on_land_auction; lease-engine.ts#leaseAuctionReserveCentsPerAcre, #settleLeaseAuction, #LeaseAuctionResult
- Representative findings: `hill-quarter-160#HQ-01` - published auction rent is not the bid gate; `home-place-40#HP-02` - auction lot can publish a rent that is not the bid gate; `river-bottom-80#RB-02` - published auction rent is not the bid gate for a priced parcel; `dads-place-240#DP-04` - sale-lot auction responses publish total cents under per-acre names
- Fix sketch: expose one `authoritativeReserveCentsPerAcre` per lot; label catalog rent and the engine quote advisory ("rent-basis only") or omit them for sale lots; normalize sale-lot settlement to per-acre before publishing (or rename to `...Cents`).
- Acceptance: displayed rent equals the minimum accepted bid and a bid between catalog rent and engine reserve is refused showing the engine number; every sale-lot `*CentsPerAcre` times acres equals its total and preview matches bid; rent lots keep today's numbers.
- Priority: P2 - misleading by 3-20x but no state corruption.

### K9. Installed drainage and parcel-feature pivot capital are missing from NAV (Medium, Low; 2 findings across 2 audits)
- Root cause: The `computeDetailedNav` structures bucket iterates `state.structures` only; `field.drainage` tile capital and a parcel-feature pivot with no machinery record are never priced although they keep working and create winterisation/burst exposure.
- Modules/files: scoring.ts#computeDetailedNav; scoring-nav-helpers.ts#infrastructureAssetNavValueCents; registry/field-work.ts#install_tile; registry/infrastructure.ts#repair_tile; water-operations.ts#servicePivot
- Representative findings: `tile-drainage-system#TD-01` - installed tile capital is missing from NAV; `pivot-irrigation-field-seam#SEAM-03` - the pivot has no NAV of its own
- Fix sketch: add `tileDrainageNavValueCents(state)` (acres x install cost x condition x drainage ratio) and a pivot equipment value when the feature exists without a machine; or expense explicitly and disclose `assetNav: false`.
- Acceptance: installing 10 acres drops NAV by cash only and the tile basis appears in the structures breakdown; a blowout lowers tile NAV but not below zero and repair restores it; a pivot machine is counted once.
- Priority: P2 - Medium; the score understates real assets.

### K10. Water-right purchase replaces active rights and hides expiry (Medium, Low; 3 findings across 2 audits)
- Root cause: `acquireWaterRight` filters the same-id right/well and writes fresh records with `usedMl: 0`; `buy_water_right` has no active-right guard, no replacement disclosure, and lets a lower-capacity source replace a higher one by default; the rights projection never publishes acres, annual limit or expiry.
- Modules/files: water-rights.ts#acquireWaterRight, #fieldWaterBudgetView; registry/water.ts#buy_water_right (rights projection)
- Representative findings: `water-right-acquisition#WRA-02` - re-purchase replaces the active right and resets annual usage; `water-right-acquisition#WRA-01` - right expiry and acres are not observable before they bite; `domestic-well#DW-02` - capacity downgrade is allowed by default
- Fix sketch: refuse a purchase while an unexpired right is active (or carry `usedMl` and return `replacedRightId`/`priorUsedMl`); refuse capacity regression unless `allowCapacityRegression: true`; publish `acres`, `annualLimitMl`, `expiresYearIndex`, `priorityYear` and an expiry deadline alert.
- Acceptance: a second same-year purchase is refused or reports carried usage and no capacity/tariff change is silent; `get_water_status` shows expiry before it bites and a near-term deadline alert fires; a first purchase is unchanged.
- Priority: P2 - Medium; re-purchasable annual limit is the closest thing to an exploit.

### K11. Soil-class premium is split across texture, yield, rent and NAV reads (Medium, Low; 2 findings across 2 audits)
- Root cause: B+ and B both map to loam and the NAV soil factor reads only nutrient ratios, so a fresh B+ parcel books about -847,158 cents of write-down; C-class effects (yield multiplier, rent multiplier, NAV, erosion) surface separately with no single explanation.
- Modules/files: registry/leases.ts#soilTextureForClass; registry/land-auctions.ts#soilTextureForClass; scoring.ts#environmentalQualityBreakdown, #SOIL_QUALITY_CENTS_PER_ACRE; soil-grading.ts#SOIL_CLASS_YIELD_MULT; lease-engine.ts#LEASE_AUCTION_PRICING
- Representative findings: `dads-place-240#DP-02` - B+ soil class does not reach the field soil profile or the NAV soil-quality factor; `hill-quarter-160#HQ-02` - C-class weakness is spread across several reads
- Fix sketch: seed class-aware nutrient/OM baselines for catalog acquisitions (or add a `soilClass` term to the soil-quality factor) with one class-premium authority; add a status note naming the class's yield/rent/NAV treatment.
- Acceptance: a B+ field shows a better nutrient prior (smaller write-down) than B and A+ better still, while a C field is unchanged or worse and an absent-soil field stays neutral; field status names the C-class effects.
- Priority: P2 - Medium; a real NAV write-down on acquisition but no minting.

### K12. Rotation penalty is applied twice and the strict refusal is unreachable (Medium, Low; 2 findings across 2 audits)
- Root cause: `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor` both derive from the same merged harvest history and multiply (0.94 x 0.96 = 0.902 for a second corn season); `rotationAcceptance`'s strict policy is never passed, so `ROTATION_REJECTED` is dead.
- Modules/files: agronomy.ts (rotation quality), crop-quality.ts#refinedRotationQualityFactor, field-history.ts#rotationAcceptance, registry-work-order-planting.ts
- Representative findings: `field-rotation-history#FH-01` - consecutive-crop penalty is applied twice; `field-rotation-history#FH-04` - strict rotation refusal is unreachable
- Fix sketch: give each factor a disjoint job (interval/pathogen vs weed pressure) or collapse to one and publish the product if layering is intended; pass a configured policy at planting or remove the strict branch and document warn-only.
- Acceptance: the realized rotation factor equals the documented composition and a first-season crop is exactly 1.0 in both authorities; under a strict config back-to-back potato is refused with `ROTATION_REJECTED` and no state change.
- Priority: P2 - Medium; yield is silently lower than documented.

### K13. Parcel features imply mechanics that do not exist (Medium, Low; 2 findings across 2 audits)
- Root cause: `flood_risk` only changes setback distance and messaging, and `irrigation_pivot` implies a water right but not the physical pivot machine; an agent cannot infer the real requirement from state.
- Modules/files: scenario.ts#parcelSetbackDistances; registry/observability.ts (flood advisory); water-rights.ts#parcelSupportsIrrigation; machinery-system.ts (pivot guard)
- Representative findings: `river-bottom-80#RB-03` - `flood_risk` is a label + setback, not a hydrology or yield mechanic; `irrigated-120#IR-03` - pivot feature vs pivot machine
- Fix sketch: if flood risk is meant to be real, key a flood-exposure multiplier into the weather/flood driver and publish it; add a guide/status note that both the water right (feature) and the pivot machine are required, or make the feature imply the machine.
- Acceptance: on equal weather the flood-risk parcel waterlogs more often than a non-flagged one while a non-flagged parcel is unchanged; an agent is told the pivot machine is required before irrigating.
- Priority: P2 - design gap; decide implement vs document.

### K14. Frost guard semantics are duplicated and arm ids are not unique (Low; 3 findings across 1 audit)
- Root cause: The guard survival factor is applied whenever a guard was stamped the previous night, even if the night was warm and no frost gate applied; two inline copies of the previous-night comparison can diverge from `frostGuardActiveOn`; `FrostArmRecord.id` omits the target day, so two arms on one day/field collide and resolve early.
- Modules/files: agronomy.ts (guardedLastNight), crop-kill-gates.ts#evaluateCropKillGates, water-rights.ts#frostGuardActiveOn, water-operations.ts (FrostArmRecord)
- Representative findings: `frost-and-winterisation#FW-02` - frost-guard survival factor reduces quality on non-frost nights; `frost-and-winterisation#FW-03` - agronomy passes inline the previous-night guard comparison; `frost-and-winterisation#FW-04` - frost-arm ids are not unique per arm
- Fix sketch: apply the survival factor only when a frost gate is active; call `frostGuardActiveOn` in both passes; include the target day and a sequence in the arm id.
- Acceptance: a warm night after arming leaves survival 1 and no thermal cut while a hard-frost night applies 0.85/0.70 and does not kill; two arms with targets 105 and 110 resolve independently; re-arming the same target returns `ALREADY_CONTAINED`.
- Priority: P2 - Low; sign-wrong penalty and early arm consumption.

### K15. Burst and winterisation notices and fees are out of sync with repair reality (Low; 2 findings across 1 audit)
- Root cause: The `BURST_PIPE` notice claims an emergency repair was posted when only the 65,000-cent bill posted, and the field stays blocked up to 21 days with no `enablingTool` or burst alert; the 6,000-cent winterisation fee posts at order activation and is neither refunded on cancel nor tied to the stamp.
- Modules/files: agronomy-field-weather.ts (BURST_PIPE notice), water-operations.ts#waterOpsAlerts, registry-work-orders.ts (winterise fee/stamp), registry/scheduler.ts (cancel)
- Representative findings: `frost-and-winterisation#FW-06` - burst notice is misleading and no burst alert exists; `frost-and-winterisation#FW-09` - winterisation fee posts at booking, not completion
- Fix sketch: reword the notice, add `enablingTool: repair_burst_pipe` and failed-asset data, emit a burst alert while active; post the winterisation fee on completion (or refund on cancel), one posting per crop year.
- Acceptance: a burst alert names `repair_burst_pipe` and clears on repair; queue+complete posts the fee once with the stamp; queue+cancel leaves no fee (or refunds) and no stamp.
- Priority: P2 - Low; agent-facing hazard plus a small unrefunded charge.

### K16. Irrigation gates and settlement misreport reasons and skip re-validation (Low; 4 findings across 3 audits)
- Root cause: An unknown field on `manage_water_ops action=frost` reaches the eligibility check as undefined and returns `CROP_NOT_FROST_TENDER`; an expired right makes `ensureFieldWater` return undefined so order time says `NO_WATER_RIGHT`; settlement never re-checks right acreage; `buy_water_right` validates then discards `acres`.
- Modules/files: registry/water-operations.ts (frost action); water-rights.ts#checkIrrigationFeasibility, #applyIrrigateCompletion; registry/water.ts#buy_water_right
- Representative findings: `frost-and-winterisation#FW-07` - unknown field on the frost action returns a crop error; `frost-and-winterisation#FW-08` - expired right reported as `NO_WATER_RIGHT` at order time; `pivot-irrigation-field-seam#SEAM-02` - settlement does not re-check the right's acreage; `frost-and-winterisation#WF-01` - `buy_water_right` accepts but ignores `acres`
- Fix sketch: return `UNKNOWN_FIELD` before eligibility; add `WATER_RIGHT_EXPIRED` when a held right is expired; re-check `order.acres > right.acres` at settlement (`WATER_RIGHT_ACREAGE_EXCEEDED` or clamp); honour `acres` or reject it explicitly.
- Acceptance: unknown id returns `UNKNOWN_FIELD` while a known bare field returns `CROP_NOT_FROST_TENDER`; expired right returns `WATER_RIGHT_EXPIRED` while no right returns `NO_WATER_RIGHT`; replacing with a 1-acre right rejects with no soil water; `acres = field.acres` is unchanged.
- Priority: P2 - Low; wrong guidance and one lost settlement guard.

### K17. Energy tariff is too small to influence irrigation decisions (Low; 2 findings across 2 audits)
- Root cause: At 1.8/0.9 kWh/ML and 12/11 cents/kWh with 0.65 efficiency, settled energy is about 33 cents/ML (well) and 15 cents/ML (surface), fractions of a cent per acre-mm, with estimate/low provenance.
- Modules/files: water.json (energy rows), water-rights.ts#irrigationEnergyKwh, #DEFAULT_PUMP_EFFICIENCY
- Representative findings: `irrigation-window-and-energy#IEW-02` - energy is economically negligible at the published rates; `river-surface-right#RS-03` - energy economics are negligible
- Fix sketch: recalibrate against a pumping-head curve or annotate the low-confidence basis; keep the tariff lookup and integer-cent posting.
- Acceptance: a published kWh/ML figure is reproducible from head and flow while the tariff lookup and posting are unchanged.
- Priority: P2 - Low; a decision-irrelevant term.

### K18. Tile drainage lifecycle has unread stamps, an unguarded charge and ignored design arguments (Low; 3 findings across 1 audit)
- Root cause: `lastTileInspectionDay/Year` are written once and never read (no inspection action); the annual drainage maintenance posts unconditionally instead of through the shared uncovered-obligation path; `install_tile` validates a design band but installs only the 15/1.1/12 default while echoing the keys as ignored.
- Modules/files: tile-drainage.ts, crop-interventions.ts, automation.ts#advanceDrainageNight, registry/field-work.ts#install_tile
- Representative findings: `tile-drainage-system#TD-03` - tile inspection stamps have no reader and no inspection action; `tile-drainage-system#TD-04` - annual drainage maintenance posts without a cash guard; `tile-drainage-system#TD-05` - `install_tile` advertises design arguments it ignores
- Fix sketch: publish `lastTileInspection` and add an inspection action (or remove the fields); use the shared obligation helper or cap the debit and record the remainder; accept and validate design keys through `validateTileSystem` or reject them.
- Acceptance: repair publishes a stamp and no repair shows absent (not a fabricated date); zero cash records a payable with cash unchanged; `spacingM: 10` installs 10 m while `spacingM: 2` is rejected.
- Priority: P2 - Low; bookkeeping and schema honesty.

### K19. Documentation calls advisory or display helpers dead, or live the wrong way round (Low; 12 findings across 10 audits)
- Root cause: Prompt notes and lat.md were not updated as readers gained callers: `fieldWaterBudgetView` and `frostGuardActiveOn` are live (only `waterStressFactor` is advisory), `crpEnrollmentEffects` has a response caller but no settlement caller, CRP now pays cash, and test-only/display helpers (`plantingRotationQuality`, `withPlantingHistoryQuality`, `withFieldAndZoneHistory`, `fieldZonesYieldFactor`, `rollupZoneScalars`, `frostHarvestGateForField`) are presented as settlement authorities.
- Modules/files: observability.ts, water-operations.ts, yield.ts#waterStressFactor, transfers-night.ts#crpRentalNight, field-history.ts, field-zones.ts, water-operations.ts#frostHarvestGateForField
- Representative findings: `domestic-well#DW-03` - documentation drift on advisory-reader status; `crp-ready-strip-35#CR-02` - `crpEnrollmentEffects` is advisory in the tool response, not the settlement authority; `field-rotation-history#FH-02` - zone+field history writer is test-only; `field-zones#FZ-05` - roll-up helpers are display-only while docs imply settlement
- Fix sketch: one docs sweep updating caller lists to match grep, naming the live authorities (`withHarvestHistoryOncePerCropYear`, `crop-zone-commit`, the agronomy rotation factors, `zoneCropValues`/`harvestZone`) and marking the rest readout/test utilities; update the stale CRP read-only caveat.
- Acceptance: each doc's caller list matches grep and a test asserts the live symbols; no code behavior changes.
- Priority: P2 - Low; zero runtime risk but it misleads every later auditor.

### K20. Lease/auction docs cite private aliases and call advisory quotes dead (Low; 9 findings across 6 audits)
- Root cause: Lease helper functions have advisory/quote callers in registry/leases.ts and observability.ts (no cash settlement) while docs say "no live caller", and docs cite module-private aliases (`SOIL_RENT_MULTIPLIER`, `AUCTION_CAP_RATE`, `COMMODITY_CYCLE_MIN/MAX`) instead of the public `LEASE_AUCTION_PRICING`.
- Modules/files: registry/leases.ts, registry/observability.ts, lease-engine.ts
- Representative findings: `home-place-40#HP-03` - documented dead helpers have advisory callers; `hill-quarter-160#HQ-04` - private constants cited as public; `irrigated-120#IR-04` - documented dead helpers have advisory callers; `crp-ready-strip-35#CR-05` - helper/constant drift
- Fix sketch: document "live advisory quote, not a settlement path" and cite `LEASE_AUCTION_PRICING` (or deliberately export the aliases); apply the same sweep to all six audits.
- Acceptance: docs match grep and tests cite the public table; no behavior change.
- Priority: P2 - Low; pure documentation.

## Cross-cutting root causes
- Catalog parcel vs field record identity split - K3, K6, K13 (features, setbacks and source only live on the catalog parcel).
- Water source identity is not persisted on the right - K2, K6, K17 (drought cut, implicit mint and energy all assume one generic source).
- Display authority vs gate authority - K8 (rent/engine quote vs reserve), K11 (soil premium across reads), K19/K20 (docs).
- NAV bucket assembly is hand-maintained per asset class - K1, K5, K9 (receivable double count, stale mortgage, missing tile/pivot).
- Zone settlement is a parallel re-implementation of the whole-field contract - K4, feeding K12's rotation factors.
- Documentation is not derived from source - K19, K20, plus the stale prompt caveats noted below.

## Backlog overlap hints
- water rights, flow, tariffs and drought availability - likely overlaps CORE_BACKLOG modules: water-values
- easement/CRP enrollment and payment terms - likely overlaps CORE_BACKLOG modules: program-terms
- mortgage interest, down payment and lease buyout cap rate - likely overlaps CORE_BACKLOG modules: finance-rates
- lessor, auction lots and parcel pricing - likely overlaps CORE_BACKLOG modules: catalog-entities
- flower grades, GDD and cooler holding - likely overlaps CORE_BACKLOG modules: flower-florist

## Context notes
- conservation-easement is the richest land audit (5 findings including the chunk's only Critical); its CE-05 economics claim is source-verified for provenance but needs-runtime for the economic conclusion.
- No audit in this chunk was runtime-probed; all findings are source-verified except CE-05's economics. Do not treat them as reproduced runtime failures.
- Stale prompt claims corrected by auditors: CRP effects are no longer read-only (CR-03); `fieldWaterBudgetView`/`frostGuardActiveOn` are live and only `waterStressFactor` is advisory (DW-03, IEW-03, RS-04, WRA-05); `buy_water_right` ignoring `acres` is not a money exploit (WF-01); the dads reserve equals catalog today so DP-06 is latent.
- Owner decisions: dads-place-240 ownership is unreachable in 365 days at opening liquidity (DP-01) - finance the sale lot, gate it, or publish a rent lot; `flood_risk` and per-zone weather are design gaps (RB-03, FFZ-03) - implement or document; the easement payment model (upfront vs paymentDueDay) needs one choice (CE-03).
- Real duplicates were merged: parcelFeatures (IR-01/RB-01/CR-04/HP-05), winterisation filter (FW-01/TD-02), drought cut (RS-01/WRA-03/IEW-01), implicit well (DW-01/RS-02/WRA-04), lease docs (HQ/HP/IR/RB/CR), advisory docs (DW/IEW/RS/WRA).
