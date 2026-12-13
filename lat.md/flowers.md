# Ornamental flower enterprise

The flower enterprise grows annual repeat-cut ornamentals for florist sale in bunch units. It is separate from food crops and bushel commodities.

`cut_flowers` and `sunflower_flowers` use flowering-stage cut windows, ornamental handling, and non-bushel sale paths; oilseed `sunflower` stays pound-denominated.

The contract is deliberately split across layers: catalog JSON owns cut windows and yield/price units, [[src/farmbench/engine/flower-contract.ts]] owns identity, bunch unit, grade ladder, and readiness gates, and [[src/farmbench/engine/flower-quality.ts]] owns the state-derived quality snapshot and its decay. [[src/farmbench/engine/crop-completion.ts]] is the only settlement site, and the direct-channel catalog owns buyer capacity. The sections below follow that order, ending with the tests that keep the non-flower paths from regressing.

## Catalog identity and units

Flower crops are a closed catalog subset with annual life and a cutting plan. The contract fixes identity, bunch units, net weight, and stems per bunch before any mass-based or market subsystem runs.

They carry `category: 'flowers'`, `stand_life_years: 1`, a per-cut GDD basis, and catalog cut windows. Purpose: keeps agronomy, storage, and market paths from treating a bunch as grain or a flower crop as perennial forage. Owner: [[src/farmbench/catalog/schemas.ts#CROP_IDS]] and [[src/farmbench/catalog/crops.ts#parseCropCatalog]]. Sync: ids, category, cutting plan, `bunch/ac` yield, and `bunch` price must agree across schema, JSON, and [[src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS]].

The canonical sale unit is [[src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT]]. Crop-specific net weight and stems per bunch serve nutrient, residue, cooling, and storage math; [[src/farmbench/catalog/data/grain-handling.json]] carries handling and [[src/farmbench/catalog/seed-populations.ts#seedPopulationBandFor]] supplies population bands.

The closed set is exactly two ids: [[src/farmbench/engine/flower-contract.ts#isFlowerCropId]] rejects the oilseed `sunflower`, whose base price is per pound. [[src/farmbench/engine/flower-contract.ts#FLOWER_YIELD_UNIT]] is `bunch/ac`, and the catalog JSON sets `cut_flowers` to four June–September cuts, a 12,000 bunch/ac ceiling, and 650c/bunch, versus three July–September cuts, 5,400 bunch/ac, and 900c/bunch for `sunflower_flowers`. [[src/farmbench/engine/flower-contract.ts#FLOWER_STEMS_PER_BUNCH]] is 10 versus 8, and [[src/farmbench/engine/flower-contract.ts#FLOWER_NET_WEIGHT_LB_PER_BUNCH]] is 0.8 versus 1.2 lb — the mirrors of the `stems_per_unit` and `net_weight_lb_per_unit` rows in the handling catalog. Both crops carry `handling_class: 'ornamental'` through [[src/farmbench/engine/flower-contract.ts#FLOWER_HANDLING_CLASS]], and all their catalog provenance is currently `estimate`/`low` confidence, so these magnitudes are provisional rather than calibrated buyer quotes. See [[events-markets#Markets and risks#Markets and prices]] for the matching per-bunch price profiles.

## Repeat-cut lifecycle

Flower stands are annual but are cut several times at flowering. The persisted cut counter is the single authority that whole-field and zoned harvest share across resets and the year boundary.

[[src/farmbench/engine/flower-contract.ts#flowerHarvestReady]] is the shared gate for whole-field and zoned harvest: the stand must be flowering, inside a catalog cut window, and below the annual cut count. [[src/farmbench/engine/crop-completion.ts]] creates annual valuation plus a persisted [[src/farmbench/engine/flower-contract.ts#FlowerCuttingState]], then resets the stand between cuts or clears it after the final cut. Whole-field history is written once per crop year at the final cut.

Zoned harvest mirrors the counters and unit rules. [[src/farmbench/engine/crop-zones.ts#harvestZone]] mints a distinct `-cutN` lot id with a `cutNumber` for each cut and appends one history row per cut, so four cuts yield four lots and four rows. Flower lots carry integer bunch quantities, flower grade, and ornamental storage quality; bushel harvest logs stay zero. Each zoned flower cut also books its own cut labour through the same `postFlowerCutLabour`/ledger authority as the whole-field path, keyed by field and zone.

[[src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows]] converts catalog month/day windows to run days, and [[src/farmbench/engine/flower-contract.ts#createFlowerCuttingState]] rejects a non-positive cut count or an empty window list, so a stand cannot be planted without a valid plan. The gate is deliberately re-checked at completion: a work order booked inside a window cannot settle after the window closes, after the cycle is exhausted, or against a stand that has since failed. A non-final cut resets the stand to `planted` with zero GDD and quality restored to 1 while incrementing `cutsThisYear`; the whole-field final cut clears the stand and writes field history with cumulative bunch yield, while the zoned path records each cut separately. [[src/farmbench/engine/flower-contract.ts#flowerBunchesToPounds]] then converts bunch counts for nutrient removal, residue, and cooling, keeping those mass-based paths off the sale unit. See [[crops#Crop development]] and [[crop-operations#Harvest losses and field history]].

## Quality, storage, and postharvest

Flower quality is derived once at harvest and decays monotonically in storage. A later sale cannot regrade a lot by caller label, and vase-life loss has a persisted starting point.

[[src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality]] derives florist grade, turgor, stem length, bloom count, damage, and vase life from persisted stand health. The grades in [[src/farmbench/engine/flower-contract.ts#FLOWER_GRADES]] use the canonical [[src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS]] haircuts, so an ungraded lot cannot settle at a grain default.

[[src/farmbench/engine/flower-quality.ts#advanceFlowerQuality]] drives Night decay from holding conditions and remaining vase life. [[src/farmbench/engine/crop-quality.ts#harvestQualityOverlay]] stamps null grain moisture and test weight, and storage exposes a bunch-only `hold_flowers` action. Value-added lines preserve quality and use engine-derived prices.

[[src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight]] delivers that persisted state to the Inbox without settling anything: each flower lot inside [[src/farmbench/engine/flower-enterprise.ts#FLOWER_EXPIRY_WARNING_DAYS]] of its vase-life expiry gets one `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` notice keyed by lot id, and each florist settlement recorded on the current day gets one `FLOWER_SETTLEMENT` notice keyed by its persisted `${yearIndex}:${cropId}:${day}` key. [[src/farmbench/engine/value-added-processing.ts#recordNightNotice]] is the shared writer: a repeated Night updates the row with the same id instead of appending a twin, and a notice with a deadline also mirrors a non-payable scheduled row so the observation's deadline wall shows it today ([[src/farmbench/engine/observe-alerts.ts#scheduledDeadline]]).

[[src/farmbench/engine/flower-quality.ts#flowerHarvestGrade]] scores cumulative quality minus infection, hail, frost, water stress, four points per delayed day, and the [[src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES]] band for persisted flowering hot days, assigning florist_a/b/c at 88/72/50 and cull below. [[src/farmbench/engine/crop-zones.ts#floweringHeatGroup]] routes both flower ids into that calibrated heat rule so a hot bloom lowers grade through the same agronomy path as other crops. The snapshot uses disease at 40% and physical damage at 60% weight, a 50 cm versus 65 cm stem base, 5 versus 2 blooms, and 7 versus 9 vase days for cut flowers versus ornamental sunflowers, clamped to 20–140 cm stems and 20–100% turgor. [[src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS]] charges 0 / 0.08 / 0.22 / 0.65 for florist_a / b / c / cull. Night decay defaults to 12°C and 70% RH, adds temperature and humidity penalties, downgrades at 35%/65% of initial vase life or 45%/25% damage, and forces cull at zero vase life or 75% damage. See [[crop-operations#Quality grading]].

## Cooler capacity and enterprise budget

A registered flower cooler is a buildable, capacity-bounded asset that gates bunch holding and funds a realised per-cut budget.

`flower_cooler` joins the tracked [[src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS]] with a published inspection day and capital basis in [[src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay]]. [[src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure]] posts one construction entry and creates a bunch-denominated structure linked to a service-tracked asset; [[src/farmbench/engine/scenario.ts#flowerCoolerStructureTemplate]] publishes the same shape without changing the opening farm.

[[src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate]] refuses holding with `COOLING_REQUIRED` when no serviceable cooler exists, recommending `build_structure` if none exists and `repair_structure` when one is unserviceable; [[src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate]] refuses an over-capacity lot with `COOLER_FULL`. [[src/farmbench/tools/registry/storage.ts#holdFlowers]] writes the cooler's setpoints and the owning structure onto the lot; caller temperature, humidity, grade and price arguments stay ignored.

Per-cut crew hours and wages come from [[src/farmbench/engine/labor.ts#postFlowerCutLabour]], which books published acre rates once per crop-year-cut key (a zoned cut appends its `field:zone` scope so two zones cannot dedupe into one posting) and posts a single wage liability. [[src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget]] aggregates ledger-settled bunch revenue and the per-crop cost stack — labour (accrued cut wages plus any direct cut-labour ledger line), cooler, packing and cull loss — and carries each line's ledger posting ids (or labour posting keys) as provenance; the shared cooler pool is allocated across crops by bunch activity so the rows still sum to the posted total. [[src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation]] publishes the same margin, cull share and enabling tools as a view for the observation layer, and its total equals the sum of the per-crop stacks.

## Markets and settlement

Flower lots settle through crop-scoped, unit-aware direct channels. Capacity unit, accepted grade, lot unit, and price unit must all agree before cash moves.

`florist_direct` accepts `florist_a/b/c` bunches, `flower_cull` accepts only cull bunches, and `oil_crush` buys existing oilseed sunflower in pounds. Owner: [[src/farmbench/engine/markets.ts]] and [[src/farmbench/tools/registry/market-channels.ts]]. Sync: capacity unit, accepted grades, lot unit, and price unit must agree before settlement.

Caller-supplied prices and grades are ignored. Bushel-only elevator, futures, drying, and insurance paths reject flower lots rather than reinterpret bunches. Specialty settlement discloses packaging state from the finished-good batch and the cooler setpoints stamped on a held bunch lot through [[src/farmbench/tools/registry/markets-specialty.ts#saleConditionProvenance]].

The channel definitions in [[src/farmbench/catalog/data/markets/markets.json]] give florist_direct an 18% premium, 2,400 bunches/day capacity, a morning slot, and 2 labour minutes per bunch; flower_cull pays -60% with 900 bunches/day, an afternoon slot, and cull-only grades; oil_crush pays 4% but is limited to `sunflower` in pounds, so a bunch cannot enter it by alias. [[src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries]] is the tool authority, and [[src/farmbench/engine/markets.ts#sellSpotLot]] refuses a lot whose booked unit differs from the crop's quote unit via the shared bushel-only gate. Caller price aliases are reported as ignored arguments rather than applied; see [[events-markets#Markets and risks#Markets and prices]] and [[marketing-channels#Direct channels]].

## Validation and evidence

Focused tests protect the flower contract and non-flower comparability. They pin the closed identity, unit gates, cut windows, grade ordering, cold-holding decay, channel routing, and oilseed non-regression.

`tests/unit/flowers.test.ts` covers catalog shape, unit gates, cut windows and counts, grade persistence, cold-holding decay, channel routing, and oilseed non-regression.

Golden and reference artifacts were regenerated after the catalog and lens changes. The reference publishes 120 counterfactual lenses, including seven flower buyer proxy lenses matching `sales-prompts/59-65`.

The catalog test asserts both ids are in `CROP_IDS`, that `FLOWER_CROP_IDS` has length two, and that oilseed `sunflower` still carries a `lb` base price; the readiness test proves mature stands and exhausted cut cycles are rejected. The quality test checks that grade index rises as quality falls, that `GRADE_DISCOUNTS` increases from florist_a to cull, and that warm, dry holding shortens vase life. The unit test converts ten bunches to 8 lb for cut flowers and 12 lb for ornamental sunflowers, rejects `corn` as a flower crop, and still resolves nutrient removal from a bunch-denominated harvest. See [[testing#Test layout]] for where these suites live.
