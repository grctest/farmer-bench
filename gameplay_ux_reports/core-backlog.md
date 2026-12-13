# Core backlog - triage of the gameplay UX reports
> Generated 2026-12-11 from all 326 reports (1175 core-dependency bullets, 1128 clusters after normalizing exact duplicates). Machine-readable twin: [CORE_BACKLOG.json](CORE_BACKLOG.json).
## How to read this
Each item is a cluster of one or more identical bullets (after lowering case and stripping code spans/punctuation). `reports` lists every report that raised the item. Buckets:
- `elysia-projection` - data already computed in the engine, only `TurnContext`/`DeskViews` wiring is missing.
- `catalog-decision` - a price, grade, threshold, capacity or feed value that needs a catalog/owner decision.
- `engine-change` - new rules, state, persistence or scheduler behavior; names the module it belongs to.
- `out-of-scope` - life-sim polish not needed for the Guided Farm loop.
## Summary
| Bucket | Clusters | Bullets |
|---|---|---|
| elysia-projection | 33 | 33 |
| catalog-decision | 473 | 490 |
| engine-change | 603 | 632 |
| out-of-scope | 19 | 20 |
By domain (clusters):
| Domain | Clusters |
|---|---|
| animals | 40 |
| automation | 30 |
| beneficial | 8 |
| certification | 12 |
| competitor | 8 |
| contractors | 80 |
| crops | 71 |
| energy | 15 |
| equipment | 142 |
| finance | 53 |
| infra | 43 |
| infrastructure | 5 |
| input | 44 |
| inputs | 4 |
| land | 35 |
| logistics | 3 |
| manure | 23 |
| perennial | 15 |
| pest | 30 |
| processing | 14 |
| program | 24 |
| sales | 266 |
| seams | 18 |
| sensor | 16 |
| water | 29 |
| weed | 11 |
| wildlife | 16 |
| workers | 73 |
## 1. Elysia projections (in scope now)
These read engine state that already exists; only the wire projection is missing. This list feeds Batch 2.
| Report | Module hint | Bullet |
|---|---|---|
| plan-prompt/animals-02-broiler.md | None | HPAI draws and control-zone rules are engine rules surfaced as events. |
| plan-prompt/animals-06-swine.md | None | ASF/PRRS radius and trace-back rules are engine compliance rules surfaced as events. |
| plan-prompt/crops-15-cover-mix.md | None | Biomass-driven nitrogen credit, weed-pressure reduction and rotation quality must be exposed by the server to be shown honestly. |
| plan-prompt/crops-16-cut-flowers.md | None | A bunch unit with florist grades, a bunch-denominated cooler and nightly decay must exist server-side. |
| plan-prompt/crops-16-cut-flowers.md | None | Per-cut Celsius GDD and the flowering maturity gate must be exposed, or the bloom meter is decoration. |
| plan-prompt/crops-17-ornamental-sunflower.md | None | A distinct crop id, stem/bunch unit and florist grades must exist in the catalog and server. |
| plan-prompt/crops-17-ornamental-sunflower.md | None | The shared pathogen/rotation group with sunflower and dry bean must be exposed at plan time. |
| plan-prompt/crops-18-corn-soybean-rotation-seam.md | None | Legume nitrogen fixation and corn removal settlement must be exposable as itemized values. |
| plan-prompt/energy-01-solar-array.md | None | Solar radiation, weather regimes and the clear-sky curve must be exposed by the server. |
| plan-prompt/energy-01-solar-array.md | None | The contracted floor and buy price are server constants; the UI can only display the receipt. |
| plan-prompt/energy-02-wind-turbine.md | None | The wind resource multiplier and its regime values must be exposed by the server and applied at settlement; the UI can only show what is published. |
| plan-prompt/energy-02-wind-turbine.md | None | Contracted floor and buy price are server constants. |
| plan-prompt/energy-04-power-export-meter.md | None | Export share, buy price and the contracted floor are server constants. |
| plan-prompt/finance-04-option-position.md | None | Margin, standing and lien gates must be exposed as structured reasons with an enabling tool. |
| plan-prompt/finance-05-futures-position.md | None | Liquidation outcome and recovery path must be exposed before the UI can promise a fair warning. |
| plan-prompt/finance-06-forward-marketing-contract.md | None | The delivery ticket and settlement amounts must be exposed by the engine, not recomputed in the browser. |
| plan-prompt/finance-07-collateral-lien.md | None | The borrowing base and eligible collateral must be exposed by the engine; the UI must not estimate them. |
| plan-prompt/finance-09-warehouse-receipt.md | None | The warehouse entity and receipt identity must come from state, not a caller-invented id. |
| plan-prompt/finance-09-warehouse-receipt.md | None | The NAV treatment of stored versus pledged grain must be readable from the scoring view. |
| plan-prompt/finance-10-emergency-microloan.md | None | The 10-day charge schedule and due-day settlement must be exposed as structured loan state. |
| plan-prompt/finance-10-emergency-microloan.md | None | The annual-equivalent figure should be published by the engine so the UI does not compute a misleading number. |
| plan-prompt/finance-10-emergency-microloan.md | None | Default and standing effects must be readable from reputation state. |
| plan-prompt/infra-01-ditch.md | None | An asset list in the observation projection is needed for a watchlist; status reads alone are not enough. |
| plan-prompt/infra-02-culvert.md | None | An assets array in the observation view is needed for the watchlist. |
| plan-prompt/infra-03-lane.md | None | The observation projection needs an asset list for the watchlist. |
| plan-prompt/infra-04-field-entrance.md | None | The asset list and paused-work-order list must be exposed in the observation or session view. |
| plan-prompt/infra-05-fence.md | None | The asset list must be visible in the observation projection. |
| plan-prompt/infra-06-gate.md | None | The asset list must be exposed in the observation projection. |
| plan-prompt/infra-07-pump.md | None | Water service effects on irrigation and stock water must be exposed as structured status. |
| plan-prompt/infra-08-generator.md | None | Grid outage events and automation pausing must be exposed in state. |
| plan-prompt/infra-10-farm-security-controls.md | None | The theft-night loss path and its breakdown must be exposed in the journal or observation. |
| plan-prompt/infrastructure-09-flower-cooler.md | None | The decay curve, grade discounts, bunch-capacity enforcement, energy formula and the exact enabling-tool gate are engine-owned; the prompt only asks that they be surfaced honestly. |
| sales-prompts/04-price-spike-event-farmer.md | None | Whether active events are exposed in the observation before a sale; the UI cannot show what the engine does not publish. |

## 2. Catalog decision packets (decided)
All packets were decided by owner delegation on 2026-12-11: **adopt the current catalog values as provisional defaults**. Each packet below keeps its original question for the record; revisit a packet only when a report shows one of its values is wrong.
### `crop-varieties-seed` - crop varieties, seed SKUs and populations
- Items: 18 - reports: 17
- Decision: Adopt the current catalog variety/seed rows as the provisional default; the UI lists them and never invents a SKU.
- Original question: Which crop varieties should ship in the starter catalog, and are current seed prices and populations the intended defaults?
### `machine-capacities` - machine capacities, widths and throughput
- Items: 56 - reports: 55
- Decision: Adopt the current catalog capacities as the default and never render a capacity the simulation does not enforce.
- Original question: Are the catalog machine capacities and working widths the intended ones, or should they be re-derived from the equipment spec sheet?
### `grading-tables` - grading tables, dockage and quality bands
- Items: 52 - reports: 45
- Decision: Adopt the current grade tables and discount schedules as the default; the UI displays the settled grade and price.
- Original question: Are the current official-grade tables and discounts the intended defaults, and which outlet should own the final grade?
### `market-prices-premiums` - market prices, premiums and fees
- Items: 227 - reports: 169
- Decision: Adopt the current catalog price and premium values as the default; the board shows a source badge rather than hard-coded numbers.
- Original question: Should premiums and fees track the current catalog values or be recalibrated to regional market data?
### `feed-values` - feed values and ration nutrition
- Items: 54 - reports: 49
- Decision: Adopt the current feed/mineral table values as the default; the ration UI reads them from the catalog.
- Original question: Are the current feed values and mineral compositions the intended defaults for the ration adequacy meter?
### `water-values` - water rights, flow and tariffs
- Items: 12 - reports: 12
- Decision: Adopt the current water catalog values as the default; the UI reads rights, flow and tariff from the source.
- Original question: Should water rights, well capacity and tariffs keep their catalog values, or be tuned to the lease scenarios?
### `sensor-content` - sensor and subscription catalog rows
- Items: 4 - reports: 6
- Decision: Keep the existing sensor/subscription rows; add new rows only when a desk needs them.
- Original question: Which sensors and subscriptions should be purchasable in the starter catalog?
### `program-terms` - program, certification and conservation terms
- Items: 10 - reports: 10
- Decision: Adopt the current program terms and premium percentages as the default; the UI renders only published terms.
- Original question: Are the current program terms, tolerances and premium percentages the intended defaults?
### `livestock-products` - livestock product grades and prices
- Items: 7 - reports: 7
- Decision: Adopt the current product grade tables and prices as the default; the UI reads them from the engine.
- Original question: Are the current livestock product grades and buyer prices the intended defaults?
### `finance-rates` - credit, insurance and tax values
- Items: 7 - reports: 7
- Decision: Adopt the current finance/insurance constants as the default; the UI displays the engine's numbers.
- Original question: Should interest, insurance premiums and credit advance rates keep their current calibrated values?
### `flower-florist` - flower varieties, grades and florist demand
- Items: 10 - reports: 10
- Decision: Adopt the current flower/florist catalog rows as the default.
- Original question: Which flower varieties, florist grades and cooler capacities should the starter catalog ship?
### `catalog-entities` - named world entities (neighbours, co-op, town, lessor)
- Items: 8 - reports: 8
- Decision: Keep the existing named entities; add names only when a report needs a specific one.
- Original question: Which named neighbours, co-op, town and lessor entries should exist in the starter world?
### `processing-lines` - processing lines, recipes and shelf life
- Items: 8 - reports: 9
- Decision: Adopt the current processing line and shelf-life tables as the default.
- Original question: Are the current processing line costs, yields and shelf-life bands the intended defaults?

## 3. Engine changes (deferred to the core engine session)
Grouped by the module the change belongs to. Low-confidence module hunts are flagged; they were assigned from the report's domain because the bullet names no module.
| Module | Items | Low-confidence |
|---|---|---|
| finance | 58 | 17 |
| crop-completion | 54 | 18 |
| machinery | 44 | 19 |
| observe | 40 | 40 |
| weather | 35 | 0 |
| scoring | 32 | 0 |
| livestock-husbandry | 29 | 1 |
| livestock-health | 26 | 0 |
| labour-system | 24 | 9 |
| storage-logistics | 22 | 0 |
| input-market | 21 | 11 |
| flower-enterprise | 20 | 0 |
| power-system | 17 | 1 |
| compliance-system | 17 | 0 |
| value-added-processing | 14 | 3 |
| contractor-capacity | 14 | 14 |
| leases | 13 | 4 |
| infrastructure-assets | 11 | 11 |
| programs | 9 | 4 |
| info-sensors | 9 | 1 |
| water-rights | 9 | 6 |
| manure-management | 9 | 8 |
| machinery-repair | 8 | 0 |
| insurance | 8 | 0 |
| drying | 8 | 0 |
| automation | 6 | 2 |
| competitor-arena | 6 | 1 |
| pests | 6 | 3 |
| agronomy | 5 | 0 |
| field-history | 5 | 0 |
| predation | 4 | 0 |
| housing-grazing | 4 | 0 |
| wildlife | 4 | 4 |
| perennial-blocks | 3 | 3 |
| markets | 3 | 0 |
| market-rhythm | 3 | 0 |
| market-system | 2 | 0 |
| facade | 1 | 1 |
Sub-types: rules-model 410, settlement-nav 96, tool-contract 30, persistence-lineage 30, compliance 19, scheduler-night 18

### Most repeated engine items
| Item | Reports | Bullet |
|---|---|---|
| B001 | 11 | Repair quotes, downtime and auction economics are engine numbers. |
| B002 | 5 | Storm damage and NAV pricing come from the engine. |
| B005 | 4 | Sale gates, lien checks and NAV. |
| B006 | 3 | Power comes from the power system. |
| B012 | 2 | Auction and lien settlement are core. |
| B013 | 2 | Repair quotes, downtime, auction fees and depreciation are engine economics. |
| B014 | 2 | Construction/wear math is engine-side. |
| B015 | 2 | Configure-before-bind refusal is a core workflow dependency. |
| B016 | 2 | Per-attachment economics are not yet evidenced; show actuals, not promises. |
| B017 | 2 | Inspection risk and seeded outcomes are engine rules. |
| B018 | 2 | The 140-day clock and inspection risk are engine rules. |
| B019 | 2 | The bearing-age gate and horizon are engine rules. |
| B020 | 2 | NAV basis versus resale is a scoring detail. |
| B022 | 2 | Spoilage behavior, lot minting and ids. |
| B027 | 1 | Natural HPAI draws and control-zone enforcement are engine rules; the UX assumes the engine reports them as events with indemnity and a blocked-sale state. |

## 4. Out of scope
| Item | Report | Bullet |
|---|---|---|
| B025 | plan-prompt/workers-06-logistics-driver.md, plan-prompt/workers-09-spray-hand.md | Off-duty life is not simulated. |
| B148 | plan-prompt/contractors-10-veterinarian.md | Individual animal personalities or home-life stories are out of scope for this professional-service surface. |
| B163 | plan-prompt/contractors-15-union-representative.md | Worker home life and off-duty stories are explicitly out of scope. |
| B793 | plan-prompt/workers-01-farm-owner.md | Worker injury and illness are seeded by the engine; the owner's own health is out of scope by design. |
| B798 | plan-prompt/workers-02-foreman.md | Injury seeding is engine-owned; the foreman's life outside work is out of scope by design. |
| B804 | plan-prompt/workers-04-field-worker.md | Off-duty life is intentionally not simulated; no housing, family or after-hours screens. |
| B807 | plan-prompt/workers-05-livestock-worker.md | Off-duty life is not simulated; no housing or family screen. |
| B810 | plan-prompt/workers-06-logistics-driver.md | Per-diem is explicitly not simulated; do not add a per-diem line to the driver's pay. |
| B813 | plan-prompt/workers-07-milker.md | Off-duty life is absent by design; no housing or family screens. |
| B816 | plan-prompt/workers-08-stockperson.md | Off-duty life is absent by design. |
| B821 | plan-prompt/workers-10-machine-operator-specialty.md | Off-duty life is not simulated; no housing or family screens for operators. |
| B825 | plan-prompt/workers-11-neighbour-farmer.md | No home-life or social relationship is simulated, and the UX should not suggest one. |
| B828 | plan-prompt/workers-12-landlord.md | No home-life or social relationship with the landlord is simulated. |
| B831 | plan-prompt/workers-13-cooperative-representative.md | No home-life or social relationship with the co-op is simulated. |
| B834 | plan-prompt/workers-14-elevator-buyer.md | No home-life dimension exists for the buyer. |
| B837 | plan-prompt/workers-15-food-bank.md | No charity narrative beyond the standing mechanic, and no home-life dimension, is simulated. |
| B850 | plan-prompt/workers-20-processor.md | No home life is simulated for the processor. |
| B853 | plan-prompt/workers-21-regulator.md | No home-life or social dimension is simulated for the regulator. |
| B885 | sales-prompts/06-macro-coupling-farmer.md | Whether an energy index exists; if not, the energy leg is out of scope and the UI must say so. |

## Exit gate
- [x] zero unclassified bullets
- [x] every engine-change names a module
- [x] every catalog bullet has default + question
- [x] every bullet has a report reference
