---
lat:
  require-code-mention: true
---
# Entity readiness tests

Dashboard-style per-file test specifications.

## animals-beef-cow-calf

Verifies BC-01 / BC-02 wean gates are state-derived: a day-7 calf cannot be processed into a full-price beef-calf lot; forged wean age and weight do not mint weanedHead or premium; repeated weaning cannot tag more live head than remain...

Covers [[tests/unit/entity-readiness/animals-beef-cow-calf.test.ts]] with 18 tests.

## animals-broiler

Verifies BR-01: batch minimums, cap and incubator planning hint: 300 and 2,500-head broiler buys clear; 2,501 exceeds the species cap; 299 is refused with BATCH_BELOW_MINIMUM; a structure cannot bypass the cap; 501 eggs exceed one...

Covers [[tests/unit/entity-readiness/animals-broiler.test.ts]] with 25 tests.

## animals-dairy-cow

Verifies DC-01 genetics merit reaches lactation: positive: above-reference EPD raises peak yield and purchase persists catalog EPDs; negative: no active dairy EPDs keep the fixed peak; forged caller EPDs cannot move recommendations;...

Covers [[tests/unit/entity-readiness/animals-dairy-cow.test.ts]] with 23 tests.

## animals-feedlot-cattle

Verifies feedlot finishing herds cannot breed or wean: cohort FCR reports the same calibrated ratio used for tick gain; breeding tools refuse feedlot stock and legacy pregnancies do not calve; a finishing herd cannot be recorded as...

Covers [[tests/unit/entity-readiness/animals-feedlot-cattle.test.ts]] with 19 tests.

## animals-fish-pond

Verifies fish-pond entity readiness: FP-01 positive: a carefully managed grade-A year clears a positive NAV margin; FP-01 negative: an unattended, downgraded pond does not clear a positive margin; FP-02: persisted grade reaches cash for...

Covers [[tests/unit/entity-readiness/animals-fish-pond.test.ts]] with 15 tests.

## animals-guardian-dog

Verifies GD-01 — cross-herd guardian effect: positive: an assigned, walked dog lowers protected-herd risk; negative: no assignment, a dead dog or a stale walk is baseline; negative: assigning a non-dog herd is rejected and leaves state...

Covers [[tests/unit/entity-readiness/animals-guardian-dog.test.ts]] with 16 tests.

## animals-honey-bees

Verifies honey-bee entity-readiness fixes: HB-01 harvest grades from persisted smoke taint and ignores caller labels; HB-02 published split readiness is the handler gate; HB-03 split and establish share a monotonic colony-id high-water...

Covers [[tests/unit/entity-readiness/animals-honey-bees.test.ts]] with 12 tests.

## animals-layer-hen

Verifies LH-01 range egg premium reaches the live sale: free-range housing earns the published 1.12 premium, caged does not; caller price and egg premium arguments cannot forge revenue; opening H-001 and a bought flock start at...

Covers [[tests/unit/entity-readiness/animals-layer-hen.test.ts]] with 23 tests.

## animals-sheep

Verifies sheep entity-readiness — SH-01 ration forbidden feed: positive: hay + sheep-mineral is complete; hay-only keeps multiplier 1; negative: sheep fed cattle mineral-mix is not a complete ration; positive: head=8 succeeds; head=80...

Covers [[tests/unit/entity-readiness/animals-sheep.test.ts]] with 35 tests.

## animals-swine

Verifies swine readiness — SW-01 species capacity: positive: a full 100-head purchase succeeds and the next head is rejected; negative: naming a facility does not bypass the species cap; positive: a sow-role purchase persists a sow...

Covers [[tests/unit/entity-readiness/animals-swine.test.ts]] with 34 tests.

## contractors-accountant

Verifies contractors/accountant entity-readiness fixes: F-01 positive: a resolved finance consult persists a state-derived projection deliverable; F-01 negative: non-finance consults and unfunded requests produce no deliverable; F-02...

Covers [[tests/unit/entity-readiness/contractors-accountant.test.ts]] with 13 tests.

## contractors-beekeeper-pollination-contract

Verifies beekeeper pollination contract fixes: BP-01 positive: in-bloom and in-season offers are observation-only rejects; BP-01 negative: the old acceptedDay >= startDay shape still fails the invariant; BP-02 positive: rented colonies...

Covers [[tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts]] with 18 tests.

## contractors-certification-auditor

Verifies CA-05 / CA-12 — audit terms discoverable, audits seeded: positive: get_certifications publishes per-program audit terms; negative: terms live only in the catalog when no tool read is used; positive: organic_transitional...

Covers [[tests/unit/entity-readiness/contractors-certification-auditor.test.ts]] with 28 tests.

## contractors-crop-consultant-agronomist

Verifies contractors/crop-consultant-agronomist entity-readiness fixes: AGRO-001 positive: a second opinion clears the conflict-verification spray hold; AGRO-001 negative: forged advice args and stale replies cannot clear a real hold;...

Covers [[tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts]] with 21 tests.

## contractors-contractor-only-capacity

Verifies contractor-only capacity-guard regressions: booked planting on a zero-machine farm, quote-charge parity, rate-tool schema, zero machine slots, contractor capacity readout, booking terms, bind rollback, seedUnit schema and hire cost.

Covers [[tests/unit/entity-readiness/contractors-contractor-only-capacity.test.ts]] with 11 tests.

## contractors-custom-baling

Verifies CB-01 fractional acres never reach a ledger posting: integer acres book safely and settle with a balanced posting; fractional acres are rejected without mutating state or throwing; a legacy fractional payable is skipped and...

Covers [[tests/unit/entity-readiness/contractors-custom-baling.test.ts]] with 15 tests.

## contractors-custom-combine-harvest

Verifies CCH-01 future combine_harvest booking settles a real harvest: positive: mature stand is cut, grain and reputation settle once; negative: immature stand defers with a maturity notice and no charge; negative: the work order maps...

Covers [[tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts]] with 28 tests.

## contractors-custom-drilling

Verifies custom-drilling contractor readiness: CD-01/CD-07 a bound, completed plant fulfils the booked drill exactly once; CD-01 an unrelated plant order never mints a stand or charges the booking; CD-01 inconsistent seed inputs cannot...

Covers [[tests/unit/entity-readiness/contractors-custom-drilling.test.ts]] with 13 tests.

## contractors-custom-hauling

Verifies CH-01 / CH-02 — whole acres and cents-per-acre pricing: fractional acres are rejected without persisting a booking; integer booking settles once with an integer ledger amount; default quote is the same cents-per-acre rate that...

Covers [[tests/unit/entity-readiness/contractors-custom-hauling.test.ts]] with 19 tests.

## contractors-custom-planting

Verifies custom-planting contractor readiness: CP-01 honoured plant settles once from the bound enabling order; CP-01 an unbound or foreign plant order never posts full cost; CP-02 malformed and foreign bookings never throw through...

Covers [[tests/unit/entity-readiness/contractors-custom-planting.test.ts]] with 13 tests.

## contractors-custom-spraying

Verifies custom-spraying contractor readiness: CS-01 fulfilled spray settles full cost once and adds no second application; CS-01 unbound or cross-field spray forfeits only the penalty; CS-02 integer acres book; fractional acres are...

Covers [[tests/unit/entity-readiness/contractors-custom-spraying.test.ts]] with 10 tests.

## contractors-custom-tillage

Verifies CT-01 - contractor till obeys the field tillage policy: no_till refuses the hire without posting cash, ledger or field effect; a conventional field still completes a real till pass; settlement grants +2 with a settled notice.

Covers [[tests/unit/entity-readiness/contractors-custom-tillage.test.ts]] with 28 tests.

## contractors-custom-trucking

Verifies CT-01 — whole acres and a safe integer locked cost: integer acres settle once with a balanced integer ledger entry; fractional acres are rejected with no booking or later ledger fault; a bare acres/rate call is refused without...

Covers [[tests/unit/entity-readiness/contractors-custom-trucking.test.ts]] with 28 tests.

## contractors-equipment-dealer

Verifies ED-01 / ED-05 / ED-08 financed purchase identity and underwriting: positive: a second financed purchase after a sale issues a distinct loan id and stays invariant-safe; negative: a recycled loan id is refused as...

Covers [[tests/unit/entity-readiness/contractors-equipment-dealer.test.ts]] with 23 tests.

## contractors-extension-bulletin

Verifies the extension bulletin advice source: the owner-hour budget resets each day, accuracy bounds realized direction, the lag is delivered on its due day, and the price cap scales with the source.

Covers [[tests/unit/entity-readiness/contractors-extension-bulletin.test.ts]] with 21 tests.

## contractors-farm-lender

Verifies FL-01 / FL-05 registered rejection codes: positive: advisory denial and guard refusals are rejected, never harness faults; negative: empty product and release-before-payoff keep specific codes; positive: only operating...

Covers [[tests/unit/entity-readiness/contractors-farm-lender.test.ts]] with 23 tests.

## contractors-field-verification-inspector

Verifies FVI-01 clean-audit credit settlement: a 0 to 5000 transition posts one cash entry and moves NAV once; later clean checks never re-post or re-pay the credit; a persisted wet lot fails a bin probe even with a favorable caller...

Covers [[tests/unit/entity-readiness/contractors-field-verification-inspector.test.ts]] with 24 tests.

## contractors-food-safety-residue-lab

Verifies FSL-01 residue-lab service: positive: a fixed-seed run buys one result, posts one fee, and the sale consumes it; negative: active withdrawal rejects the screen without a fee; negative: caller-supplied result and fee arguments...

Covers [[tests/unit/entity-readiness/contractors-food-safety-residue-lab.test.ts]] with 28 tests.

## contractors-insurance-adjuster

Verifies IA-01 crop-loss notice deduplication: a repeated same-day report is ALREADY_FILED and leaves one notice; the invariant hub still rejects genuinely duplicate notice ids; a second claim against one recorded loss is ALREADY_FILED.

Covers [[tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts]] with 21 tests.

## contractors-lawyer

Verifies lawyer consultancy fixes: LAW-02 positive: status publishes lawyer economics and lag before booking; LAW-02 negative: caller economics never change the catalog fee; LAW-01 positive: an adverse contract review holds a real sale...

Covers [[tests/unit/entity-readiness/contractors-lawyer.test.ts]] with 15 tests.

## contractors-nutritionist

Verifies contractors/nutritionist entity-readiness fixes: NUT-001 positive: a resolved reply changes herd ration and feed value once, fee not recharged; NUT-001 negative: unresolved, unknown, out-of-scope and repeat applications do not...

Covers [[tests/unit/entity-readiness/contractors-nutritionist.test.ts]] with 17 tests.

## contractors-paid-weather-service

Verifies PWS-01 weather topic returns a real seeded forecast: positive: weather read carries a bounded forecast point and interval; positive: station plus subscription tighten the paid forecast band; negative: unknown topics are...

Covers [[tests/unit/entity-readiness/contractors-paid-weather-service.test.ts]] with 26 tests.

## contractors-tile-drainage-installer

Verifies TDI-C1 - tiling hire installs the drainage asset: immediate tiling installs tile, posts structures, and drains soil water; plain till never installs tile and a second tiling hire does not double-post; a booked tiling hire...

Covers [[tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts]] with 18 tests.

## contractors-union-representative

Verifies contractors/union-representative entity-readiness fixes: H-1 positive: consult_union_rep is registered and books one paid consult; H-1 negative: unknown tool names still fail and names stay unique; H-2 positive: low-confidence...

Covers [[tests/unit/entity-readiness/contractors-union-representative.test.ts]] with 13 tests.

## contractors-veterinarian

Verifies contractors/veterinarian entity-readiness fixes: VET-01 positive: persisted standing prices the consult and rises on booking; VET-01 positive: reply settlement updates standing with bounded confidence; VET-01 negative:...

Covers [[tests/unit/entity-readiness/contractors-veterinarian.test.ts]] with 15 tests.

## crops-alfalfa

Verifies ALF-01 hay harvest moisture reaches settlement: a dry window cures hay into the ideal band; rain before the cut pushes moisture past the safe band and adds loss; a graded alfalfa cut persists a non-null hay moisture on the lot.

Covers [[tests/unit/entity-readiness/crops-alfalfa.test.ts]] with 34 tests.

## crops-corn-early

Verifies CE-01 early-corn variety traits reach settlement: the early SKU resolves its 55% disease, 96% yield and 1150 GDD traits; planted sensitivities and GDD target carry the variety, not a neutral stand; a wrong-crop SKU, missing...

Covers [[tests/unit/entity-readiness/crops-corn-early.test.ts]] with 18 tests.

## crops-corn-early-report

Verifies corn-early readiness findings F-01..F-08: replant trigger, unharvested marker, inherited handling profile, steeper late tiers, RMA deadline, provenance confidence, disease ordering and variety maturity.

The positive and negative regressions cover replant target/deadline, the `get_crop_guide` profile alias, provenance defaulting to low, and the variety GDD clamp. Covers [[tests/unit/entity-readiness/crops-corn-early-report.test.ts]] with 16 tests.

## crops-cover-mix

Verifies CM-01 soil-service credit posts once from the catalog: positive: one balanced posting of acres x 5000 and a matching NAV gain; negative: a second termination and a non-cover field never re-post; the posting is a valid balanced...

Covers [[tests/unit/entity-readiness/crops-cover-mix.test.ts]] with 30 tests.

## crops-oats

Verifies OAT-01 straw_yielding flag mints a byproduct lot at harvest: oats harvest mints one straw-bedding kg lot plus other_income; a non-straw crop mints no lot and a pre-mature harvest is rejected; plant_intercrop accepts the oats...

Covers [[tests/unit/entity-readiness/crops-oats.test.ts]] with 32 tests.

## crops-sorghum

Verifies F-01 explicit published sorghum drought-hedge Ky with telemetry: sorghum maps to a shallow published curve, flatter than corn; identical ET deficits cut corn more than sorghum; telemetry is emitted; unmapped crops keep the...

Covers [[tests/unit/entity-readiness/crops-sorghum.test.ts]] with 24 tests.

## crops-sugar-beet

Verifies SB-01 sugar-beet quality is published to the agent: a standing beet field projects sugar, tare, grade and value factor; the quality schedule publishes beet bands but grain crops do not; an owned beet lifter clears the...

Covers [[tests/unit/entity-readiness/crops-sugar-beet.test.ts]] with 17 tests.

## crops-sunflower

Verifies SF-01 pounds-denominated oilseed storage and spoilage: positive: harvest stamps oilseed storage quality and a wet holding clock, store_grain accepts lb into a bu bin; positive: stored oilseed shrink and grade age across nights;...

Covers [[tests/unit/entity-readiness/crops-sunflower.test.ts]] with 33 tests.

## ditch-entity-readiness

Verifies the ditch entity-readiness fixes: the failed ditch no longer blocks its own construct order; construct completion applies the 10-point gain once with a notice; monthly wear gives the day-90 inspection non-zero risk; the field service factor is persisted and consumed; aliases reach the handlers.

Covers [[tests/unit/ditch-entity-readiness.test.ts]] with 22 tests.

## field-entrance-entity-readiness

Verifies the `field_entrance` readiness fixes: year-aware overdue clock, unblocked construct repair, monthly wear and service uplift, year-scoped inspection draw, clean dispose, storm write-down notice, unique default ids and the flood cap.

Covers [[tests/unit/field-entrance-entity-readiness.test.ts]] with 20 tests.

## equipment-baler-hay-equipment

Verifies BALER-001 bale binding requires the baler and its power floor: positive: tractor plus the 75-hp baler attachment is legal; negative: a tractor without the baler cannot bale; positive: a wet lot loses quantity with a balanced...

Covers [[tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts]] with 25 tests.

## equipment-barn-and-machine-shed

Verifies BMS-01 barn services follow structure condition: positive: a sound barn houses the full head count; positive: a storm-failed barn removes 20 head of capacity; negative: infrastructure-only failure still applies the 20-head loss...

Covers [[tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts]] with 26 tests.

## equipment-beet-defoliator-lifter

Verifies BDL-001 bound harvest implement must cover the crop: positive: a scoped lifter bound to its own crop clears the verdict; negative: the beet set bound to a potato job is refused even when a potato lifter is owned; negative:...

Covers [[tests/unit/entity-readiness/equipment-beet-defoliator-lifter.test.ts]] with 15 tests.

## equipment-bulk-milk-tank

Verifies BT-01 tank machine is the herd cooler: a delivered bound tank carries real cooler capacity; a grounded or out-of-service tank stops cooling and blocks collect; condition reaches cooling capacity before the grounding floor.

Covers [[tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts]] with 20 tests.

## equipment-chisel-plow-12ft

Verifies CP12-001 calibrate cannot mint condition or NAV without a priced kind: a no-kind call is rejected and leaves resale untouched; repeated no-kind calls across rounds still cannot raise resale; a 150 hp tractor plus the 150 hp...

Covers [[tests/unit/entity-readiness/equipment-chisel-plow-12ft.test.ts]] with 31 tests.

## equipment-combine-class7

Verifies CC7-001: live combine settlement is the single authority: in-window calibrated pass keeps full graded bushels and emits no loss notice; stale calibration debits the base rotor loss and emits one notice; a 12 kph pass loses...

Covers [[tests/unit/entity-readiness/equipment-combine-class7.test.ts]] with 8 tests.

## equipment-corn-header-8row

Verifies F-01 published opening resale is the persisted resale: positive: the condition-60 catalog anchor is persisted once; negative: the old condition-scaled 252000 basis is gone; positive: swapping a grain header for the corn header...

Covers [[tests/unit/entity-readiness/equipment-corn-header-8row.test.ts]] with 30 tests.

## equipment-field-cultivator-15ft

Verifies FC-01 till binding enforces the cultivator and 150 hp power unit: positive: 150 hp tractor + cultivator activates a till order; negative: a 75 hp tractor, bare tractor and lone cultivator are refused; the shared verdict mirrors...

Covers [[tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts]] with 33 tests.

## equipment-forage-cutter

Verifies FC-02 cutter harvest is reachable on its scoped crops: positive: a mower with harvest cover is a scoped harvest implement; negative: out-of-scope harvest crops are refused, not queued; positive: a day-0 dry cut prices at the...

Covers [[tests/unit/entity-readiness/equipment-forage-cutter.test.ts]] with 15 tests.

## equipment-fuel-tank-and-water-system

Verifies FTW-01 / FTW-05 fuel observation and quote are live: observation reports real diesel litres, reserve states and a 120c base quote; a drained machine is the only low-reserve row after a refuel consumes the lot; catalog...

Covers [[tests/unit/entity-readiness/equipment-fuel-tank-and-water-system.test.ts]] with 16 tests.

## equipment-grain-bin-and-silo

Verifies GB-01 failed-storage spoilage is bin-scoped: positive: only the linked failed asset prices its own structure; negative: store_grain refuses a failed structure without mutation; positive: rebuilding the hopper bin debits cash...

Covers [[tests/unit/entity-readiness/equipment-grain-bin-and-silo.test.ts]] with 23 tests.

## equipment-grain-header-20ft

Verifies F-01 published opening resale is the persisted resale: positive: the condition-60 anchor is persisted without a second scaling; negative: NAV bucket carries the anchor, not the old 288000 figure; positive: switching from the...

Covers [[tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts]] with 21 tests.

## equipment-greenhouse

Verifies GH-01 disposal clears every protected-structure seam: selling a greenhouse removes cover, climate, NAV asset and energy; disable action clears the seams without a sale; in-use and unknown sales still fail without mutating the...

Covers [[tests/unit/entity-readiness/equipment-greenhouse.test.ts]] with 25 tests.

## equipment-milking-parlor

Verifies MP-01 parlor-bound milking: positive: a delivered parlor consumes operator hours and mints one lot; negative: a grounded parlor rejects without changing herd, lots or cash; negative: no parlor returns the enabling buy hint.

Covers [[tests/unit/entity-readiness/equipment-milking-parlor.test.ts]] with 26 tests.

## equipment-mulcher

Verifies MUL-001 bound-machine capability gates mulch and cover termination: positive: an owned mulcher attached to the tractor authorises terminate_cover; negative: a bare tractor cannot claim a fleet-owned mulcher; positive: the...

Covers [[tests/unit/entity-readiness/equipment-mulcher.test.ts]] with 19 tests.

## equipment-planter-16row

Verifies P16-01 calibration consequences reach the stand: an overdue planter thins population and seed quality; a calibrated planter keeps the full seeded population; a 16-row attachment plans 12.2 m and caps at 9 ac/h.

Covers [[tests/unit/entity-readiness/equipment-planter-16row.test.ts]] with 20 tests.

## equipment-planter-8row

Verifies F-01 overdue planter degrades the persisted stand: an overdue planter thins population by the seed-error share and lowers quality; a freshly calibrated planter keeps the baseline population; an active plant order without a...

Covers [[tests/unit/entity-readiness/equipment-planter-8row.test.ts]] with 16 tests.

## equipment-potato-harvester-2row

Verifies PH2-001: bound machine crop scope gates harvest binding: a bought potato lifter binds a mature potato field; a combine cannot bind a potato order even when a lifter is owned; a potato lifter cannot bind a sugar-beet order even...

Covers [[tests/unit/entity-readiness/equipment-potato-harvester-2row.test.ts]] with 14 tests.

## equipment-potato-planter-4row

Verifies PP4-01 calibration consequences reach the stand and the notice: positive: a never-calibrated planter posts an actionable notice; negative: a freshly calibrated planter posts no such notice; negative: a never-calibrated stand is...

Covers [[tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts]] with 17 tests.

## equipment-pull-type-sprayer-60ft

Verifies SPS-60-01 sprayer wear and calibration follow the attached implement: an overdue attached sprayer takes wear and posts a waste notice; a freshly calibrated sprayer posts no waste and takes only wear; a 50 hp power unit with the...

Covers [[tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts]] with 22 tests.

## equipment-roller

Verifies R-01 / R-13 calibration cannot mint condition or fake a routine: an empty kind is refused and condition is unchanged; a roller rejects tyres; a planter still accepts planter; a lease is persisted, disclosed, priced from the...

Covers [[tests/unit/entity-readiness/equipment-roller.test.ts]] with 19 tests.

## equipment-root-storage-cellar

Verifies RSC-01 / RSC-13 exported schema reachability: provider-facing schemas expose the build and repair identifiers; a schema-shaped call with an invalid unit still refuses the build; build posts the calibrated quote and consumes...

Covers [[tests/unit/entity-readiness/equipment-root-storage-cellar.test.ts]] with 20 tests.

## equipment-row-crop-tractor-150

Verifies RC150-001 work-order binding enforces per-machine power and capability: a 150-hp tractor with a 150-hp planter binds a plant order; a 200-hp implement never binds to the bare 150-hp tractor; winter diesel in a freeze has no...

Covers [[tests/unit/entity-readiness/equipment-row-crop-tractor-150.test.ts]] with 30 tests.

## equipment-row-crop-tractor-300

Verifies F01 leased 300-hp tractor is stamped and cannot be disposed of: a lease persists leased and expiry stamps on the machine; leasing blocks listing, selling and relisting without mutating state; lease expiry drops the asset and...

Covers [[tests/unit/entity-readiness/equipment-row-crop-tractor-300.test.ts]] with 21 tests.

## equipment-row-hoe

Verifies RH-001 calibration cannot mint condition: negative: no kind and an inapplicable kind leave condition and state intact; positive: a published kind stamps its day without changing condition; positive: a bound hoe settles at hoe...

Covers [[tests/unit/entity-readiness/equipment-row-hoe.test.ts]] with 22 tests.

## equipment-second-grain-truck

Verifies F-SGT-01 completed haul settles exactly once: a repeated completion mints one received lot, one fee and one ticket; two orders on one source lot create two distinct received lots; a 1,000 bu elevator haul burns from distance,...

Covers [[tests/unit/entity-readiness/equipment-second-grain-truck.test.ts]] with 25 tests (adds SGT-F-01..11 regressions: queue-idle settlement, contractor haul fallback, route-distance fuel, used NAV basis, cargo-bed unload, transport_machine operation, per-unit trailer config, freight-basis disclosure, breakdown condition clause, haul-authority docs and crop test-weight gates).

## equipment-self-propelled-sprayer

Verifies FB-SP-01 completion tick keeps the final progress consequences: a completing spray order retains its binding and settles wear, tank, waste and notice; a calibrated sprayer produces no waste notice and repeats idempotently; a...

Covers [[tests/unit/entity-readiness/equipment-self-propelled-sprayer.test.ts]] with 17 tests.

## equipment-skid-loader

Verifies SL-001 construct work orders restore a structure exactly once: positive: a structure-targeted construct order raises condition and resale once; negative: unknown structure and missing structure target are refused; positive: a...

Covers [[tests/unit/entity-readiness/equipment-skid-loader.test.ts]] with 21 tests.

## equipment-stone-picker

Verifies SP-01 catalog capacity governs the published work-order rate: positive: a bound picker yields the catalog 3 ac/h without caller geometry; negative: caller geometry cannot override the catalog plan; positive: the 75 hp tractor...

Covers [[tests/unit/entity-readiness/equipment-stone-picker.test.ts]] with 24 tests.

## equipment-subsoiler

Verifies SUB-01 catalog-derived work-order capacity: positive: a bound 3 m subsoiler keeps catalog acres/hour and ignores caller geometry; negative: the public start_work_order tool also passes the capacity catalog; positive: a 45 cm...

Covers [[tests/unit/entity-readiness/equipment-subsoiler.test.ts]] with 19 tests.

## equipment-tmr-mixer

Verifies TM-01 machine-bound ration loop: a delivered wagon mixes, debits lots, posts fuel/wear and stamps the herd; no wagon, or a grounded wagon, rejects without mutating state; the exported schema and dispatch validator admit every...

Covers [[tests/unit/entity-readiness/equipment-tmr-mixer.test.ts]] with 20 tests.

## fence-entity-readiness

Verifies the fence entity-readiness fixes: overdue clock reset, one linked opening fence book, healthy-fence theft deterrence, monthly wear, construct recovery, named pasture refusals, the 15% flood cap and the localized drift.

Covers [[tests/unit/fence-entity-readiness.test.ts]] with 23 tests.

## gate-entity-readiness

Verifies the gate entity-readiness fixes: overdue clock reset, gate theft deterrence, own-field passability, wear, countdown, construct completion, field block, refusal naming and the 15% flood cap.

Covers [[tests/unit/gate-entity-readiness.test.ts]] with 20 tests.

## lane-entity-readiness

Verifies the lane entity-readiness fixes: year-aware overdue clock, monthly wear, construct repair, field service factor, year-scoped draw, storm write-down, dispose, schema and observation rows.

Covers [[tests/unit/lane-entity-readiness.test.ts]] with 20 tests.

## pump-entity-readiness

Verifies the pump entity-readiness fixes: overdue reset, in-flight irrigation block, pump uplift, wear, construct, signed countdown, status pump rows, attribution, year-keyed draw and drift.

Covers [[tests/unit/pump-entity-readiness.test.ts]] with 19 tests.

## workers-cooperative-representative

Verifies cooperative representative: patronage and quality gates: OB-CR-01 positive: 1000 bu earn exactly one 5000c patronage split; OB-CR-01 negative: repeated Night sweep and corrupt equity are rejected; OB-CR-02 positive: wet and...

Covers [[tests/unit/entity-readiness/workers-cooperative-representative.test.ts]] with 19 tests.

## workers-equipment-operator

Verifies EO-01 role-to-band wage resolution: operator maps to the machinery band and hires inside it; rejects an operator below the machinery floor without moving cash; unpaid wages lower NAV and appear in the obligations bucket.

Covers [[tests/unit/entity-readiness/workers-equipment-operator.test.ts]] with 25 tests.

## workers-farm-owner

Verifies FO-01 reserved owner identity: hiring a normal hand keeps exactly one owner node and a valid hierarchy; hiring W-owner is rejected with no state change; a hand-crafted employed owner fails the hierarchy invariant and draws no wage.

Covers [[tests/unit/entity-readiness/workers-farm-owner.test.ts]] with 9 tests.

## workers-food-bank

Verifies FB-01 - donation food-safety, traceability and soundness gate: positive: a sound unsellable-grade lot donates once with no cash posting; negative: an active residue hold is refused non-destructively with an enabling tool;...

Covers [[tests/unit/entity-readiness/workers-food-bank.test.ts]] with 20 tests.

## workers-landlord

Verifies LAND-01 named lessor reachability: positive: a catalog lessor is addressable and bound to a new lease; negative: an unknown lessor is rejected without mutation; positive: a single resolved key moves the signed NAV bucket.

Covers [[tests/unit/entity-readiness/workers-landlord.test.ts]] with 29 tests.

## workers-livestock-worker

Verifies LW-01 livestock wage band is role-specific: accepts both published bounds and stores the requested wage; rejects out-of-band wages without mutating state; a qualified stockperson can roster and complete vaccinate.

Covers [[tests/unit/entity-readiness/workers-livestock-worker.test.ts]] with 23 tests.

## workers-machine-operator-specialty

Verifies MOS-01 machine-operator specialty at binding: positive: a specialized hand above the 0.6 floor qualifies for harvest; negative: an unspecialized or wrong-specialty hand is rejected; negative: a bound machine crossing condition...

Covers [[tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts]] with 24 tests.

## workers-milker

Verifies MK-01 / MK-10 milking is a real specialty-gated operation: positive: a skilled rested milker binds the collect and drives quality; negative: a stockperson cannot bind milking and no lot is minted; negative: sub-floor skill and...

Covers [[tests/unit/entity-readiness/workers-milker.test.ts]] with 23 tests.

## workers-neighbour-farmer

Verifies NF-01 / NF-04 - equipment share is a derived-fee, persisted loan: lending a machine posts only the published rate and records a loan; caller fee is ignored, duplicate lending is refused and return closes the loan; integer buy...

Covers [[tests/unit/entity-readiness/workers-neighbour-farmer.test.ts]] with 20 tests.

## workers-spray-hand

Verifies SH-01 state-derived label gates: active REI and plant-back stamps block a call with no timing args; an unstamped field books and an unmet caller override still blocks; declaring a certificate at hire is rejected with the...

Covers [[tests/unit/entity-readiness/workers-spray-hand.test.ts]] with 31 tests.

## workers-stockperson

Verifies SP-02 stock specialty gates chore binding: qualified stockperson binds a night check; a worker without the specialty is rejected without mutation; owner re-review releases the withholding to wages payable.

Covers [[tests/unit/entity-readiness/workers-stockperson.test.ts]] with 14 tests.

## competitors elevator queue

Verifies the shared elevator queue reserves the farm's slot share, keys demand to the shared receiving band, and mirrors a farm delivery reservation.

Covers [[tests/unit/entity-readiness/competitors-elevator-queue.test.ts]].

## certifications-grass-fed

Verifies grass-fed certification fixes: full livestock premium, reinstatement keeps records, year grace window, expiry/renewal, sale-time grazing check, observation hints and the outlet schema.

Covers [[tests/unit/entity-readiness/certifications-grass-fed.test.ts]] with 29 tests.

## local-csa-certification

Verifies local CSA certification fixes: unit-independent value cap, outlet id gate, acres/due-day observation, suspended/expired next tools and the withheld-premium notice tool.

Covers [[tests/unit/entity-readiness/local-csa-certification.test.ts]] with 9 tests.

## certifications-pollinator

Verifies pollinator-friendly certification fixes: state-derived habitat gate, completed-work corroboration, reinstatement record retention, observation next-tool hints and the reinstatement deadline year.

Covers [[tests/unit/entity-readiness/certifications-pollinator.test.ts]] with 14 tests.

## welfare-certified-implementation

Verifies welfare certification fixes: whole-acreage enrolment pricing, uncapped processor premium, shared record-count rule, card next tool, expiry, duplicate evidence, direct-channel withholding, notice tools, program surface and lapse.

Covers [[tests/unit/entity-readiness/welfare-certified-implementation.test.ts]] with 14 tests.

## logistics feed mill receiver

Verifies the feed mill is a ranked market channel with its own delivery slots and loaded receiving band, its day band stays charged after a haul completes, its queue reads only its own booking, and its booking never stamps the shared arena slot.

Covers [[tests/unit/entity-readiness/logistics-feed-mill-receiver.test.ts]] with 10 tests.

## finance-option-position

Verifies option-position fixes: standing-aware maintenance floor, integer option args, no dead floor field, contract-size gate, rolled expiry visibility, mark invariants and settlement pricing.

Covers [[tests/unit/entity-readiness/finance-option-position.test.ts]] with 9 tests.
