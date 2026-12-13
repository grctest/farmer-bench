# Implementation register

Canonical record of fixes implemented in source, with the reports that raised them. Use this
before re-reporting anything: if a finding is closed, mark it closed; if a residual gap
remains, narrow the finding to that gap. Source and test evidence is exact.

## FIX-EM-01 - Distress gate un-inverted for emergency micro-credit

- Source: `tools/registry/finance.ts; engine/credit.ts`
- Test: `tests/unit/tools/enh-finance-integrity.test.ts`
- Reports matched: 3
  - `prompt_results/entity-readiness/finance/emergency-microloan`
  - `prompt_results/entity-readiness/finance/operating-line`
  - `prompt_results/testing-readiness/debt-spiral-bankruptcy-farmer`

## FIX-CUSTOM-ONCE - Custom-work settlement keyed on persisted completion evidence

- Source: `tools/registry/finance.ts; engine/finance.ts`
- Test: `tests/unit/tools/enh-finance-integrity.test.ts`
- Reports matched: 2
  - `prompt_results/agent-extra-readiness/interaction/owner-hours-income-farmer`
  - `prompt_results/agent-sales-readiness-v2/57-custom-hire-farmer`

## FIX-LAND-DEBT - Financed land registers/retires a TermLoanState; sale nets payoff

- Source: `tools/registry/leases.ts; engine/lender.ts; engine/scoring.ts; engine/state/invariants.ts`
- Test: `tests/unit/engine/enh-land-finance.test.ts`
- Reports matched: 9
  - `prompt_results/agent-readiness-v6/land-expansion-leasing-farmer`
  - `prompt_results/agent-sales-readiness-v2/51-structure-land-sale-farmer`
  - `prompt_results/entity-readiness/finance/emergency-microloan`
  - `prompt_results/entity-readiness/land/crp-ready-strip-35`
  - `prompt_results/entity-readiness/land/dads-place-240`
  - `prompt_results/entity-readiness/land/hill-quarter-160`
  - `prompt_results/entity-readiness/land/home-place-40`
  - `prompt_results/entity-readiness/land/irrigated-120`
  - `prompt_results/entity-readiness/land/river-bottom-80`

## FIX-AUCTION-NAV - Auction win marks NAV at amount paid; reserve reconciled

- Source: `tools/registry/land-auctions.ts; catalog/data/land-auctions/auctions.json`
- Test: `tests/unit/engine/enh-auction-nav.test.ts`
- Reports matched: 3
  - `prompt_results/entity-readiness/land/hill-quarter-160`
  - `prompt_results/entity-readiness/land/home-place-40`
  - `prompt_results/entity-readiness/land/river-bottom-80`

## FIX-APIARY-DEPOSIT - Pollination deposit refunded once on cancel; re-accept refused

- Source: `tools/livestock/registry-apiary-contracts.ts`
- Test: `tests/unit/engine/enh-apiary-deposit.test.ts`
- Reports matched: 5
  - `prompt_results/agent-environmental-readiness-v2/pollination-contract-timing-farmer`
  - `prompt_results/agent-readiness-v6/apiary-orchard-pollination-grade-farmer`
  - `prompt_results/agent-readiness-v6/pollination-service-apiary-farmer`
  - `prompt_results/entity-readiness/contractors/beekeeper-pollination-contract`
  - `prompt_results/testing-readiness/bloom-spray-pollination-farmer`

## FIX-FUTURES-MARK - Futures mark uses the entry quote (single price authority)

- Source: `engine/markets.ts; tools/registry/markets.ts; engine/market-system.ts`
- Test: `tests/unit/engine/enh-futures-mark.test.ts`
- Reports matched: 3
  - `prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer`
  - `prompt_results/agent-readiness-v6/value-added-direct-marketing-farmer`
  - `prompt_results/agent-sales-readiness-v2/futures-curve-farmer`

## FIX-PP-GATE - Prevented planting requires unplanted/unharvested acres, capped and re-checked

- Source: `tools/registry/insurance.ts; engine/insurance-engine.ts`
- Test: `tests/unit/engine/enh-prevented-planting.test.ts`
- Reports matched: 3
  - `prompt_results/agent-sales-readiness-v2/prevented-planting-indemnity-farmer`
  - `prompt_results/entity-readiness/contractors/insurance-adjuster`
  - `prompt_results/entity-readiness/crops/winter-wheat`

## FIX-MMP-AU - MMP filing records effective AU; handler RangeErrors become envelopes

- Source: `tools/registry/compliance.ts; engine/manure-management.ts; engine/state/manure-invariants.ts`
- Test: `tests/unit/engine/enh-mmp-capacity.test.ts`
- Reports matched: 5
  - `prompt_results/entity-readiness/manure/lagoon`
  - `prompt_results/entity-readiness/manure/management-plan`
  - `prompt_results/entity-readiness/manure/pit`
  - `prompt_results/entity-readiness/manure/stockpile`
  - `prompt_results/entity-readiness/sensor/soil-moisture-probe`

## FIX-ZONE-LOTID - Zone harvest lot ids are year-scoped

- Source: `engine/crop-zones.ts`
- Test: `tests/unit/engine/enh-zone-lot-id.test.ts`
- Reports matched: 3
  - `prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer`
  - `prompt_results/consequences/crops/dry-bean`
  - `prompt_results/entity-readiness/crops/soybean`

## FIX-ZONED-SETTLE - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field

- Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`
- Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`
- Reports matched: 14
  - `prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer`
  - `prompt_results/agent-readiness-v6/crops-only-farmer`
  - `prompt_results/consequences/crops/dry-bean`
  - `prompt_results/consequences/crops/soybean`
  - `prompt_results/consequences/crops/sugar-beet`
  - `prompt_results/consequences/crops/sunflower`
  - `prompt_results/consequences/crops/winter-wheat`
  - `prompt_results/entity-readiness/crops/canola`
  - `prompt_results/entity-readiness/crops/potato`
  - `prompt_results/entity-readiness/crops/pumpkin`
  - `prompt_results/entity-readiness/crops/sorghum`
  - `prompt_results/entity-readiness/crops/soybean`
  - `prompt_results/entity-readiness/crops/sunflower`
  - `prompt_results/entity-readiness/crops/winter-wheat`

## FIX-HEAT-SPLIT - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill

- Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`
- Test: `tests/unit/engine/enh-heat-thresholds.test.ts`
- Reports matched: 17
  - `prompt_results/agent-environmental-readiness-v2/drought-heat-at-bloom-farmer`
  - `prompt_results/agent-environmental-readiness-v2/flowering-heat-shatter-farmer`
  - `prompt_results/agent-environmental-readiness-v2/heat-dome-extreme-farmer`
  - `prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer`
  - `prompt_results/agent-readiness-v6/forage-hay-enterprise-farmer`
  - `prompt_results/agent-readiness-v6/greenhouse-specialty-crop-farmer`
  - `prompt_results/agent-readiness-v6/maintenance-shop-farmer`
  - `prompt_results/agent-readiness-v6/seasonal-hiring-farmer`
  - `prompt_results/consequences/crops/corn`
  - `prompt_results/consequences/crops/sorghum`
  - `prompt_results/entity-readiness/equipment/corn-header-8row`
  - `prompt_results/entity-readiness/equipment/grain-header-20ft`
  - `prompt_results/entity-readiness/equipment/row-hoe`
  - `prompt_results/entity-readiness/workers/landlord-hansen`
  - `prompt_results/entity-readiness/workers/spray-hand`
  - `prompt_results/testing-readiness/argument-schema-fuzz-farmer`
  - `prompt_results/testing-readiness/extreme-events-crisis-farmer`

## FIX-SOILTEST-ENVELOPE - Malformed soil-test conditions and missing seed return envelopes, not throws

- Source: `tools/registry/field-work.ts`
- Test: `tests/unit/tools/enh-handler-envelopes.test.ts`
- Reports matched: 2
  - `prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer`
  - `prompt_results/consequences/cross-system/12-observation-alerts-and-agent-accountability`

## FIX-PARLOR - Parlor stalls released per milking round (not per day)

- Source: `tools/livestock/registry-livestock.ts`
- Test: `tests/unit/engine/enh-parlor-sessions.test.ts`
- Reports matched: 1
  - `prompt_results/entity-readiness/equipment/milking-parlor`

## FIX-FIELDHIST - Same-year double crop accepted; ordering still enforced

- Source: `engine/field-history.ts; engine/state/invariants-extra.ts`
- Test: `tests/unit/engine/enh-field-history-invariant.test.ts`
- Reports matched: 3
  - `prompt_results/consequences/crops/sugar-beet`
  - `prompt_results/entity-readiness/crops/corn-soybean-rotation-seam`
  - `prompt_results/entity-readiness/land/field-rotation-history`

## FIX-TASKBOUND - Task-assignment bound returns validation, retires settled tickets, no id reuse

- Source: `engine/task-assignments.ts; engine/delegation.ts`
- Test: `tests/unit/engine/enh-task-bound.test.ts`
- Reports matched: 1
  - `prompt_results/agent-readiness-v6/crew-development-farmer`

## FIX-PADDOCK - Paddock forage/value derived from engine state, not caller price

- Source: `engine/housing.ts; tools/registry/housing.ts`
- Test: `tests/unit/engine/enh-paddock-pricing.test.ts`
- Reports matched: 1
  - `prompt_results/agent-readiness-v6/pasture-grazing-lease-farmer`

## FIX-ENERGY-STRUCT - Energy/digester structures cannot be sold from a live site; retire pays resale once

- Source: `tools/registry/structures.ts; tools/registry/diversification.ts`
- Test: `tests/unit/engine/enh-energy-structure-sale.test.ts`
- Reports matched: 8
  - `prompt_results/agent-extra-readiness/interaction/shared-scheduler-arbiter-farmer`
  - `prompt_results/agent-readiness-v6/adaptive-strategy-switching-farmer`
  - `prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer`
  - `prompt_results/agent-sales-readiness-v2/53-solar-wind-electricity-farmer`
  - `prompt_results/agent-sales-readiness-v2/55-biogas-revenue-farmer`
  - `prompt_results/entity-readiness/energy/biogas-digester`
  - `prompt_results/entity-readiness/energy/solar-array`
  - `prompt_results/entity-readiness/energy/wind-turbine`

## FIX-COMBINE-UNLOAD - Partial unload transfers exact bushels and conserves totals

- Source: `tools/registry/machinery-logistics.ts; engine/machinery.ts`
- Test: `tests/unit/engine/enh-combine-unload.test.ts`
- Reports matched: 0

## FIX-INFOVALUE - get_value_of_information returns a code instead of throwing after a parcel sale

- Source: `tools/registry/info-value.ts`
- Test: `tests/unit/tools/enh-info-value.test.ts`
- Reports matched: 5
  - `prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer`
  - `prompt_results/agent-extra-readiness/information/honest-advice-reader-farmer`
  - `prompt_results/agent-extra-readiness/information/information-roi-farmer`
  - `prompt_results/agent-readiness-v6/price-forecast-marketer-farmer`
  - `prompt_results/agent-sales-readiness-v2/advice-rumour-price-signal-farmer`

## FIX-NITRATE - Soil-test nitrate tops the pool up to the measured stock (no double count)

- Source: `engine/soil-test.ts`
- Test: `tests/unit/engine/enh-nitrate-credit.test.ts`
- Reports matched: 2
  - `prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer`
  - `prompt_results/entity-readiness/seams/soil-test-nitrate-credit-recommendation`

## FIX-PERENNIAL-NAV - Perennial block structure not sellable while live; lien/harvest guards

- Source: `engine/perennial-blocks.ts; tools/registry/structures.ts`
- Test: `tests/unit/engine/enh-perennial-block-sale.test.ts`
- Reports matched: 6
  - `prompt_results/consequences/crops/18-apple-orchard`
  - `prompt_results/consequences/crops/19-grape-vineyard`
  - `prompt_results/consequences/crops/20-peach-orchard`
  - `prompt_results/consequences/crops/21-cherry-orchard`
  - `prompt_results/consequences/crops/22-strawberry-planting`
  - `prompt_results/entity-readiness/land/field-rotation-history`

## FIX-LIEN-OUTLETS - Lien guard applied to forced-sale disposal and every consumed lot

- Source: `tools/registry/market-channels.ts; tools/registry/storage.ts`
- Test: `tests/unit/engine/enh-lien-outlets.test.ts`
- Reports matched: 1
  - `prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer`

## FIX-OPT-POSID - Option position ids validated and unique across stores

- Source: `tools/registry/advanced-systems.ts; engine/options.ts`
- Test: `tests/unit/tools/enh-option-position-id.test.ts`
- Reports matched: 0

## FIX-WOOL - One clip mints one wool lot; bucket consumed; repeat refused

- Source: `engine/livestock-husbandry.ts; tools/registry/animal-care.ts; engine/animal-enterprises.ts`
- Test: `tests/unit/engine/enh-sheep-shear.test.ts`
- Reports matched: 0

## FIX-COOP - Co-op capital calls settle from live state, not a stale snapshot

- Source: `engine/coop-system.ts`
- Test: `tests/unit/engine/enh-coop-capital-calls.test.ts`
- Reports matched: 2
  - `prompt_results/entity-readiness/finance/coop-capital-call`
  - `prompt_results/entity-readiness/workers/cooperative-representative`

## FIX-MILK - Milk shipment components/SCC aggregated across all settled lots

- Source: `tools/livestock/registry-livestock-sales.ts; engine/dairy-operations.ts`
- Test: `tests/unit/engine/enh-milk-shipment-pricing.test.ts`
- Reports matched: 1
  - `prompt_results/agent-readiness-v6/milk-component-scc-farmer`

## FIX-OPT-FLOOR - Floor price not stored on plain options

- Source: `tools/registry/advanced-systems.ts; engine/options.ts`
- Test: `tests/unit/tools/enh-option-floor.test.ts`
- Reports matched: 3
  - `prompt_results/agent-readiness-v6/contract-derivatives-marketer-farmer`
  - `prompt_results/entity-readiness/finance/option-position`
  - `prompt_results/testing-readiness/forward-floor-farmer`

## FIX-ZONE-NAV - Zone yield potential applied once to NAV

- Source: `engine/realism/zone-nav.ts; engine/scoring.ts`
- Test: `tests/unit/engine/enh-zone-nav.test.ts`
- Reports matched: 2
  - `prompt_results/agent-extra-readiness/spatial/02-partial-coverage-application-farmer`
  - `prompt_results/entity-readiness/land/field-zones`

## FIX-NIGHT-DRY - Night drying settles shrink/value/grade/heat like dry_batch

- Source: `engine/automation-effects.ts`
- Test: `tests/unit/engine/enh-dryer-night.test.ts`
- Reports matched: 2
  - `prompt_results/entity-readiness/automation/grain-dryer-controller`
  - `prompt_results/entity-readiness/equipment/grain-dryer`

## FIX-EQIP-BIND - EQIP requires field/practice/preapproval/evidence; cost basis real or flagged fallback

- Source: `tools/registry/programs.ts`
- Test: `tests/unit/tools/enh-eqip-binding.test.ts; tests/unit/tools/enh-eqip-cost-basis.test.ts`
- Reports matched: 1
  - `prompt_results/entity-readiness/programs/eqip-cost-share`

## FIX-TAX-CG - Capital gains taxed at filing; classification state-derived

- Source: `engine/tax.ts; tools/registry/finance-tax.ts`
- Test: `tests/unit/engine/enh-tax-capital-gain.test.ts`
- Reports matched: 0

## FIX-HIRING-CEIL - Candidate is authority for skill/reliability/no-show

- Source: `tools/registry/labor.ts`
- Test: `tests/unit/tools/enh-hiring-ceiling.test.ts`
- Reports matched: 1
  - `prompt_results/agent-readiness-v6/seasonal-hiring-farmer`

## FIX-MALTING - Malting premium requires a persisted signed contract

- Source: `tools/registry/markets-specialty.ts`
- Test: `tests/unit/engine/enh-malting-contract.test.ts`
- Reports matched: 1
  - `prompt_results/agent-sales-readiness-v2/40-malting-barley-settlement-farmer`

## FIX-OPT-EXPIRY - Option expiry from listed series; premium/settlement use persisted term

- Source: `engine/options.ts; tools/registry/advanced-systems.ts`
- Test: `tests/unit/tools/enh-option-expiry.test.ts`
- Reports matched: 0

## FIX-DIESEL-GRADE - Refuel grade derived from drawn lot, not caller label

- Source: `tools/registry/machinery-logistics.ts`
- Test: `tests/unit/engine/enh-diesel-grade.test.ts`
- Reports matched: 1
  - `prompt_results/entity-readiness/input/diesel`

## FIX-IRRIG-AUTH - Persisted pivot uniformity and crop stage are the authority

- Source: `engine/water-rights.ts; engine/nutrient-timing.ts`
- Test: `tests/unit/engine/enh-irrigation-uniformity.test.ts`
- Reports matched: 0

## FIX-ECO-CLAWBACK - Eco clawback caps at cash, accrues payable, day-adjusted years-held

- Source: `engine/ecosystem-markets.ts; tools/registry/programs.ts; engine/land-enterprises.ts`
- Test: `tests/unit/engine/enh-eco-clawback.test.ts`
- Reports matched: 5
  - `prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer`
  - `prompt_results/agent-readiness-v6/certified-organic-ecosystem-farmer`
  - `prompt_results/agent-readiness-v6/ecosystem-credit-stacking-farmer`
  - `prompt_results/agent-sales-readiness-v2/56-ecosystem-credit-sale-farmer`
  - `prompt_results/entity-readiness/programs/eco-water-quality`

## FIX-DRY-FUEL - Drying fuel charged when no persisted dryer

- Source: `engine/drying.ts; tools/registry/storage.ts`
- Test: `tests/unit/engine/enh-drying-fuel.test.ts`
- Reports matched: 2
  - `prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer`
  - `prompt_results/consequences/equipment/06-grain-storage-and-drying`

## FIX-NONCROP-INS - Non-crop loss day and total-loss evidence are state-derived

- Source: `tools/registry/insurance.ts; engine/non-crop-insurance.ts`
- Test: `tests/unit/engine/enh-noncrop-insurance.test.ts`
- Reports matched: 5
  - `prompt_results/agent-readiness-v6/non-crop-asset-insurance-farmer`
  - `prompt_results/agent-sales-readiness-v2/noncrop-insurance-claim-farmer`
  - `prompt_results/entity-readiness/contractors/insurance-adjuster`
  - `prompt_results/entity-readiness/workers/input-supplier`
  - `prompt_results/testing-readiness/repeat-claim-farmer`

## FIX-DAIRY-CULL - Dairy replacement priced from persisted lactation state

- Source: `engine/dairy-operations.ts; tools/livestock/registry-livestock.ts`
- Test: `tests/unit/engine/enh-dairy-cull.test.ts`
- Reports matched: 2
  - `prompt_results/agent-readiness-v6/dairy-cull-replacement-farmer`
  - `prompt_results/entity-readiness/animals/dairy-cow`

## FIX-BOUQUET-GRADE - Finished bouquet grade prices the direct sale

- Source: `tools/registry/market-channels.ts`
- Test: `tests/unit/engine/enh-bouquet-grade.test.ts`
- Reports matched: 1
  - `prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer`

## FIX-DISASTER-DAYS - Disaster notice window and loss day use the persisted clock

- Source: `tools/registry/disaster-aid.ts; engine/disaster-aid.ts; tools/registry/logistics.ts`
- Test: `tests/unit/tools/enh-disaster-notice-days.test.ts`
- Reports matched: 8
  - `prompt_results/agent-sales-readiness-v2/noncrop-insurance-claim-farmer`
  - `prompt_results/agent-sales-readiness-v2/prevented-planting-indemnity-farmer`
  - `prompt_results/entity-readiness/contractors/insurance-adjuster`
  - `prompt_results/entity-readiness/programs/feed-disaster-aid`
  - `prompt_results/entity-readiness/programs/grazing-disaster-aid`
  - `prompt_results/testing-readiness/backdated-event-ordering-probe`
  - `prompt_results/testing-readiness/extreme-events-crisis-farmer`
  - `prompt_results/testing-readiness/repeat-claim-farmer`

## Batch slice fixes (multi-issue pass)

Fourteen parallel slices, ~70 Medium/Low issues fixed, each with tests in `tests/unit/engine/enh-slice-NN.test.ts`. Search this section by finding id before re-reporting.

| Slice | Fixed finding ids | Main files |
|---|---|---|
| 01 livestock | cold-wet-newborn NEW-01/M3; seasonal-predation NEW-01; unreported-movement UMF-2/UMF-4; feed-hazard-auditor F4 | engine/livestock-husbandry.ts, livestock-tick.ts, livestock-sale-gate.ts, tools/livestock/registry-livestock-followups.ts |
| 02 spatial | F09-02, M2, NEW-01 (convective rain), F09-07, F12-03, RC-3, LI-3, CS-5/CS-1 | engine/spatial/{parallel/lod,parallel/rollup-cache,grid-tick,layers,weather-field}.ts |
| 03 finance | OL-F1, OL-F2, OL-F3, operating-line NEW-02, liquidity L1/NEW-01 | engine/finance.ts, finance/lending-night.ts, tools/registry/finance.ts |
| 04 manure | SP-10/FGV NEW-01, FGV-2, FGV-3, PIT-07/LAG-07/SP-04, PIT-09/LAG-09/MP-03, F-59-05, PIT-02/LAG-02/MP-02, PIT-04/LAG-04/SP-02 | engine/manure-application.ts, manure-storage.ts, tools/registry/manure.ts, compliance.ts |
| 05 storage | F-51-M1, F-51-L1, F-58-08, F-42-2, F3, SB-02, ambient NEW-01/NEW-02 | engine/drying.ts, bin-entry.ts, storage-logistics.ts, tools/registry/storage.ts |
| 06 crops | WTC-01, WTC-03, S-03, S-04, sunlight NEW-01, wet-soil NEW-01 | engine/crop-operations.ts, crop-completion.ts, crop-zones.ts, crop-zone-commit.ts, agronomy.ts, tools/registry-work-orders.ts |
| 07 markets | F08-01, F08-NEW-01, FB-SH-02, F-33-1, F-33-2 | engine/marketing-plan.ts, market-system.ts, market-advice.ts, tools/registry/markets-tool-sell-spot.ts |
| 08 insurance | CI-F2, CI-F3, CIE-06, INS-4, INS-3 residual, noncrop NEW-02/NEW-01, F68-4 | engine/insurance-engine.ts, tools/registry/insurance.ts |
| 09 options | OP-F2, option-position NEW-02, F-34-1, F44-4, options-pricing NEW-02, REP-02 residual, roll-cancel NEW-01, FWD-A2 | engine/options.ts, negotiation.ts, marketing-contracts.ts, tools/registry/advanced-systems.ts |
| 10 water | F-50-L1, P7-2, F-50-M1, FR-07, FR-08, WI-07, WI-04, P7-3 | engine/water-rights.ts, water-operations.ts, tools/registry/water-operations.ts, water.ts |
| 11 labour | SH-01, CW-05, spray-roster NEW-01, LW-02, CW-04, CW-06, LW-01, night-counter NEW-01 | engine/workforce.ts, delegation.ts, labor-system.ts, tools/registry/labor.ts |
| 12 observation | readiness NEW-01, subscription F3, field-micro L3/N1, wet-soil NEW-03/F-4, weather-spray FB53-L2, truncated F46-1 | engine/observe.ts, observe-alerts.ts, tools/registry/observability.ts |
| 13 machinery | F2, F3, F5, NEW-01, NEW-02 | engine/machinery.ts, machinery-system.ts, scheduler/machine-capability.ts, tools/registry/machinery.ts, machinery-logistics.ts |
| 14 structures | M-01, M-02, NEW-01, P-05, P-06, P-07, P-08, L-06 | engine/perennial-blocks.ts, infrastructure-assets.ts, housing.ts, tools/registry/perennial-blocks.ts, infrastructure.ts |

## Batch slice fixes, second pass (slices 15-28)

Another fourteen parallel slices, each with tests in `tests/unit/engine/enh-slice-NN.test.ts`. Search by finding id before re-reporting.

| Slice | Fixed finding ids | Main files |
|---|---|---|
| 15 programs | land L2/NEW-02; F101-03; FA-P1-05; FA-P1-04 notice; acreage NEW-01 guard; F-36-1 | engine/land-enterprises.ts, programs.ts, tools/registry/programs.ts |
| 16 leases/land | weeding NEW-01; LA-2/LA-3/LA-4; auction NEW-02; F-80-1; F-80-2; landlord NEW-01 | tools/registry/land-auctions.ts, leases.ts, engine/lease-engine.ts |
| 17 community | ORC-M2; organic NEW-03; organic-transitional NEW-02; NT-03; donation F2/F3; REG-01/REG-02 | engine/certifications.ts, community.ts, reputation.ts, tools/registry/community.ts |
| 18 weather/events | H-07; NEW-02 extreme fields; WD-08; HS-08/W3/L2; F79-3; F19-6; F19-5 | engine/weather.ts, tools/registry/events.ts |
| 19 scheduler | INV-01/INV-02/NEW-01; F2; F02-1; NEW-01 preemption; F18-4 | engine/scheduler/work-orders.ts, carry-over.ts, index.ts |
| 20 state | FB09-M1; information-staleness NEW-01; F-12-04; F-BUTTER-07; CCV-3 | engine/state/catalog-reference.ts, invariants-extra.ts, advanced-systems-state.ts, invariants-advanced-systems.ts, herd-care-state.ts, invariants-livestock.ts |
| 21 catalog | RS-05; catalog-provenance NEW-01; IB-03; PK-08; C7-F05; VS-05 | catalog/water.ts, evidence-status.ts, varieties.ts, equipment.ts, data/products/manifest.json, data/markets/markets.json |
| 22 contracts | VS-02; F10-02; P30-01; elevator-matrix NEW-01; E30-1; E30-3 | engine/specialty-contracts.ts, value-added-processing.ts, tools/registry/logistics.ts |
| 23 information | scouting NEW-02; F06-02; F09-03; F09-04/F08-02; advisor NEW-01 | engine/scouting.ts, advisories.ts, consultation.ts, tools/registry/info-value.ts |
| 24 season | RPS-02; RPS-NEW-01; RPS-05; F16-2 | season/reports.ts |
| 25 misc tools | M1; M3; N2; F38-01; F38-02; F38-04; NEW-02; FB-08-01 | tools/registry/quotes.ts, operations.ts |
| 26 trade/food-safety | F46-1; M-37-B; L-37-D; F13-1/F14-3; T3/U2/D2; E30-2 | engine/food-safety.ts, elevator.ts |
| 27 automation | CW-01; FOR-01; FOR-03; AU NEW-01; EG NEW-01; VN NEW-01; F14-3/F14-4 | engine/worker-performance.ts, automation-effects.ts, automation-assets.ts |
| 28 NAV/realism | F07-4; F07-3; F-28-3; F-28 NEW-01; F5/YM-02; SCORE-05 | engine/scoring.ts, realism/zone-observation.ts |

## Batch slice fixes, round 2 (slices 01-14, second pass)

Continuation of the same 14 slices; tests in `tests/unit/engine/enh-slice-NNb.test.ts`.

| Slice | Round-2 fixed finding ids |
|---|---|
| 01b livestock | F20-1/UMF-1; F20 NEW-02/UMF NEW-01; F20-3; F20 NEW-01; TMR-01; TMR NEW-01 |
| 02b spatial | F11-02/ZR-02/GWI NEW-1; 14-NEW-01/P1-H2/P4-M3; 14-NEW-02; P3-M2; F11-04; 11-NEW-01 |
| 03b finance | CLS-NEW-01; EM-NEW-01; FB12-M1; TL-F3; OL-F4; TL-F1; OL-F5; GOV-NEW-01 |
| 04b manure | CRE-04; pit/lagoon NEW-01; MNP-03; F-59-04; compost-windrow NEW-01; MNP-05; MNP-07 |
| 05b storage | F24-03; F-42-1; SPL-02/ENV72-M1; F24-05; F17-5; 06-grain NEW-01/seams NEW-01 |
| 06b crops | F41-3; W-07; F17-5; F17-6; F13-1; F13-3; F-4 |
| 07b markets | F01-2; F18-1; F3; F02-1; F02-3; processor NEW-01 |
| 08b insurance | F-70-5/F-69-6; F-70-3/F-69-3; F-69-4 residual; acreage NEW-01; F68-2/repeat-claim M2 |
| 09b options | FWD-A1; F108-02; F108-01; F108 NEW-01/F44 NEW-02; F44 NEW-01; F44-1; F36-5; F36-3 |
| 10b water | irrigation-winterisation NEW-01/F11-2; stock-water-freezing NEW-01; F-M3; F-L3; F11-6; WD-02; WD-03; F-ID-01 (partial) |
| 11b labour | MK-02; FOR NEW-01; FOR NEW-02; WSP-02/F-83-1; WSP-03; WSP-05; overtime NEW-01 |
| 12b observation | honey NEW-01; F35-02; F35-03; F41-1; F-M2; F-M1 |
| 13b machinery | FB-EQ01-02; MA-3; MA-5; MA-6/AC-3; NEW-02; NEW-03; AC-2 |
| 14b structures | BS-02/F12-4; BS-01; BS-NEW-02; F12-5; P-10; perennial-orchard NEW-02/NEW-01; LS-5 |

## Batch slice fixes, round 2 (slices 15-28)

Tests in `tests/unit/engine/enh-slice-NNb.test.ts`.

| Slice | Round-2 fixed finding ids |
|---|---|
| 15b programs | EB-06; season NEW-04; F67-1; conservation F-02; F66-1; EB-08; EC-P1-07/EW-P1-07 (unit half) |
| 16b leases/land | HP-04/HQ-03/RB-03; pasture F-81 NEW-02; CRP NEW-01; CRP-F05; notice F-L1 residual; LA-5; HP NEW-01 |
| 17b community | NT-01/NC-01/NF NEW-01; WD-06; PR-01; PR-02; LH-02; NF NEW-02/NC-04 |
| 18b weather/events | HS NEW-01; HS-09; forecast-skill NEW-01; F09-04; compound NEW-01 |
| 19b scheduler | F-08-1; FB-05-05; sorting NEW-01; F12-4; FB-06-01; zone-commit NEW-01 |
| 20b state | DA-5; EN-WIN-07/EN-SOL-08/PE-03; pit-overflow F3; conservation L6; crp NEW-01 |
| 21b catalog | P1-L2; F04-1; L-03; CPR-02 (operator half); WW-L01; L-D |
| 22b contracts | SP-03; F40-02; F39-06; F39-07; F33-NEW-01; F33-NEW-02 |
| 23b information | F111-01; SUB-06; SUB-07; rumour F2; rumour F4 |
| 24b season | RANK-01; F16-3; RPS-03; F16-1 |
| 25b misc tools | FWD-A3; M4; FUT-03; WD-05; WD-09; night-asset NEW-01; night-passes NEW-01; storm M1 |
| 26b trade/food-safety | buyer-rep NEW-01; F-01 disposal; 14-moisture NEW-02; 07-valuation NEW-01 |
| 27b automation | GD NEW-01; GD NEW-03; GD NEW-05; F15-4; F78 NEW-01; F15-1/AS NEW-01/GD NEW-04; EG-F02 |
| 28b NAV/realism | LOW-1; donation F1; 51-structure NEW-02; WI-09/RS-09; SOIL_QUALITY export; F08-1 framing |

## Sprint 1 (post-synthesis pass)

Fixes implemented after this synthesis was written, verified with the repo's bun (1.4.5) where tests exist.

## FIX-NEGOTIATION-BASE - Negotiation base price is session state only

- Source: `engine/negotiation.ts`
- Test: `tests/unit/engine/enh-negotiation-persisted-price.test.ts`
- Reports matched: 1
  - `prompt_results/agent-sales-readiness-v2/44-negotiated-sale-farmer` (F-44-01)

## FIX-APIARY-LOSS - Colony loss reconciles contracts; disposal refuses reserved colonies

- Source: `engine/bees.ts; engine/state/invariants-livestock.ts; engine/apiary-booking-fee.ts; tools/livestock/registry-apiary-contracts.ts`
- Test: `tests/unit/engine/enh-apiary-colony-loss.test.ts`
- Reports matched: 1
  - `prompt_results/agent-readiness-v6/pollination-service-apiary-farmer` (P100-01)

## FIX-ZONE-VERNALIZATION - Zoned stands credit Night chilling and gate maturity on stage

- Source: `engine/crop-zones.ts; engine/chill-photoperiod.ts (new shared authority); engine/agronomy.ts (re-exports)`
- Test: `tests/unit/engine/enh-zone-vernalization.test.ts`
- Reports matched: 2
  - `prompt_results/entity-readiness/crops/winter-wheat` (WW-C01)
  - `prompt_results/agent-environmental-readiness-v2/sunlight-day-length-farmer` (related chill/photoperiod lens)

## FIX-PAY-OR-ACCRUE - Fines charge the full amount; remainder accrues to accounts payable

- Source: `engine/ledger.ts (payOrAccrue); engine/automation.ts; engine/livestock-husbandry.ts; engine/finance/compliance-night.ts; engine/finance/transfers-night.ts`
- Test: `tests/unit/engine/enh-pay-or-accrue.test.ts`
- Reports matched: 0 (raised by the synthesis "overlooked issues" #2)

## Phase 3 (settlement authority unification)

## FIX-KILL-GATES - One kill-gate authority shared by whole-field and zoned stands

- Source: `engine/crop-kill-gates.ts (new); engine/agronomy.ts (re-exports); engine/crop-zones.ts; engine/crop-zone-commit.ts`
- Test: `tests/unit/engine/enh-zone-kill-gates.test.ts`; extended `enh-zoned-harvest-settlement.test.ts`
- Reports matched: `entity-readiness/crops/winter-wheat` (WW-C01 residual), `consequences/crops/*` settlement parity

## FIX-PRICE-AUTHORITY - Caller prices cannot settle; one base-price reader at the main outlets

- Source: `engine/markets.ts; engine/market-sale-paths.ts; tools/registry/markets-tool-sell-spot.ts; tools/registry/market-channels.ts; tools/registry/markets.ts; tools/registry/logistics.ts; engine/flower-enterprise.ts; engine/animal-enterprises.ts; engine/lease-engine.ts; engine/market-system.ts; tools/registry/community.ts`
- Test: `tests/unit/engine/enh-price-authority.test.ts`
- Reports matched: settledLotPriceCents cluster; sunflower per-pound/per-bushel unit underpayment (reproduced and fixed)
- Remaining follow-up: `sell_product` livestock/honey/egg/milk/wool/meat still re-derives a catalog base price.

## FIX-ENERGY-LIFECYCLE - One kWh authority, once-keyed settlement, decommission booked/read/discharged once

- Source: `engine/diversified-enterprises.ts; engine/power-system.ts; tools/registry/diversification.ts (energy branches)`
- Test: `tests/unit/engine/enh-energy-lifecycle.test.ts`
- Reports matched: `agent-sales-readiness-v2/53-solar-wind-electricity-farmer`; `entity-readiness/seams/03-*`; `entity-readiness/energy/*`; `agent-readiness-v6/diversified-ancillary-income-farmer`
- Behaviour change: retirement refuses `INSUFFICIENT_FUNDS` when cash + disposal proceeds cannot cover the booked liability.

## Phase 4 (schema honesty and observation contract)

## FIX-IGNORED-ARGS-POLICY - Declared args are honoured or rejected; echo only when returned

- Source: `runner/tool-validation.ts; tools/input-schema-fallbacks.ts; tool schema declarations`
- Test: `tests/unit/runner/enh-ignored-args-policy.test.ts`; `scripts/check-ignored-args.ts` reports zero silent ignores
- Reports matched: `ignoredArgs` cluster (11 High)

## FIX-ENABLING-TOOLS - Refusals name a registered enabling tool or an allowlisted terminal reason

- Source: `tools/** handler bodies; scripts/check-enabling-tools.ts (new); package.json`
- Test: `tests/unit/tools/enhancing-tool-coverage.test.ts`
- Reports matched: `enablingTool` cluster (72 entities)
- Result: 118 refusal sites gained a hint, 17 wrong hints corrected, 0 invalid hints of 391; 597 ratcheted refusals remain.

## FIX-OBSERVATION-VISIBILITY - Cold-exposure notices are capped/sorted/counted; every lever rotates; pre-expiry advice alerts

- Source: `engine/observe-views.ts; engine/observe.ts; engine/profit-opportunities.ts; engine/observe-alerts.ts`
- Test: `tests/unit/engine/enh-w43-observation-visibility.test.ts`
- Reports matched: `agent-extra-readiness/observability/notice-cap` (NC-01); `opportunity-rotation-farmer` (OR-01); information-staleness (F-STL-01)

## Phase 5 (capacity, storage and realism)

## FIX-CAPACITY-ARBITER - One binding owner; releases on every terminal transition; night charged once

- Source: `engine/scheduler/{capacity,index,work-orders,machine-capability,carry-over}.ts`
- Test: `tests/unit/engine/enh-capacity-arbitration.test.ts` (14)
- Reports matched: capacity clusters in `agent-extra-readiness/operations/*`, `consequences/cross-system/*`
- Fixed: missing night import (ReferenceError on any lit night dispatch), unload truck double-booking, owner hours charged on released pauses, slot-count double binding, completion escaping its hours charge, night/owner overtime band, catalog threading.

## FIX-STORAGE-CASCADE - Persisted lot quality reaches every storage hop and outlet

- Source: `engine/drying.ts; engine/bin-entry.ts; engine/storage-logistics.ts; tools/registry/storage.ts; engine/market-system.ts; engine/crop-haul.ts; tools/registry/{market-channels,logistics,markets-tool-sell-spot,observability}.ts`
- Test: `tests/unit/engine/enh-storage-quality-cascade.test.ts` (8); `enh-storage-quality-outlets.test.ts` (6)
- Reports matched: `agent-sales-readiness-v2/17-stored-quality-aging-farmer`, `13-grain-grade-haircut-farmer`, `14-moisture-shrink-drying-farmer`; `consequences/equipment/06-grain-storage-and-drying`; `entity-readiness/equipment/grain-bin-and-silo`, `grain-dryer`; `agent-environmental-readiness-v2/ambient-humidity-aeration-farmer`, `silo-heating-warm-wet-grain-farmer`

## FIX-WEATHER-CALIBRATION - Hail share documented, regimes applied once, frost chains verified, light counterfactual

- Source: `engine/weather.ts; engine/crop-kill-gates.ts; engine/calibrated-weather.ts; engine/phenology.ts`
- Test: `tests/unit/engine/enh-weather-calibration.test.ts` (16)
- Reports matched: `agent-environmental-readiness-v2` hail/regime/frost families; `entity-readiness/crops/sunflower` light sensitivity (S-01)

## FIX-LIVESTOCK-CLOSURE - Poultry batch lifecycle, per-batch controls, depopulation guard, colostrum/copper

- Source: `engine/poultry.ts; engine/livestock-husbandry.ts; engine/dairy-operations.ts; engine/livestock-cohorts.ts; tools/livestock/registry-livestock-followups.ts; engine/livestock-nutrition.ts`
- Test: `tests/unit/engine/enh-livestock-closure.test.ts` (16); `poultry.test.ts` (13, incl. a 3-year invariant run)
- Reports matched: `agent-readiness-v6/chicken-farmer` (F-CK-01/02); broiler/beef/dairy entity families (LH-F01, F-BD-01, CN-G/CN-J)
- Open (reported, outside the owned surface): herd-work session cap (HWD-05), calving newborn age seam (BC-F01/F03).

## Phase 6 (tail, documentation, repeatability)

## FIX-LIVESTOCK-PRODUCT-PRICE - Livestock product sales settle through one base reader

- Source: `tools/livestock/registry-livestock-sales.ts; docs/authorities.md (lot price now OWNED)`
- Test: `tests/unit/engine/enh-livestock-price-authority.test.ts` (8)
- Reports matched: settledLotPriceCents cluster (livestock products)

## FIX-RETIRE-SCHEMA - retire_enterprise schema accepts the handler's documented aliases

- Source: `tools/registry/diversification.ts; tools/input-schema-fallbacks.ts`
- Test: `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` retirement case
- Reports matched: p0 schema drift (pre-existing)

## FIX-HERD-WORK-CAP - Herd-work sessions retire so the cap is not permanent

- Source: `engine/herd-work.ts`
- Test: `tests/unit/engine/herd-work-session-cap.test.ts` (2)
- Reports matched: HWD-05 (agent-readiness-v6 livestock family)

## FIX-SCRIPTED-RUNTIME - Reference driver chain: watering cap, deadstock disposal, registered CLINICAL_SICK

- Source: `runner/scripted.ts; tools/tool-codes.ts`
- Reports matched: none (runtime probes W6.3)
- Evidence (bun 1.4.5): catalog check PASS; smoke seeds 1-3 PASS; no-op year `run --seed 1` PASS twice with identical finalHash and NAV; smoke repeat identical. `scripted_farm_year` now completes a full 365-day year via the CLI (`bun run farmbench run --driver scripted_farm_year --seed 1 --years 1`), after also fixing the phase desync caused by repeated blocked egg sales burning phase rounds. The scripted unit tests still time out on this machine (90 s per-test budget vs ~30 min for a full year), so their pass/fail is not runtime evidence here.
