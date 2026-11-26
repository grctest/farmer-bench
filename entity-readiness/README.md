# FarmBench individual-entity readiness audits
This index covers the 102 standalone entity audits defined by [`plan-prompt/`](../plan-prompt/README.md). Each audit asks whether **one** crop, animal, worker/stakeholder, machine/fixed asset, or hireable contractor/expert is simulated end to end — exposed, reachable, executed, effective, observable and recoverable, settled and durable, and repeatable and economical — under the shared current-source audit contract.
## Method (shared by every audit)
Source-first: all non-test `lat.md/*.md` plus root `README.md` and `CHANGELOG.md` were read first, then current `src/` was traced from `TOOL_REGISTRY` through `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`, handler, engine mutation, scheduler/Night, observation, ledger/scoring and invariants. Prior audits were consulted only as leads, never as current-status evidence. Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. No `bun test`, full check chain, dispatcher probe or live provider was run, so no audit claims runtime success. Findings are ranked Critical/High/Medium/Low with an exact file/symbol fix and positive and negative regression scenarios. Technical support and economic viability are reported separately. The audits are read-only: no source, test, catalog, configuration or `lat.md/` file was modified.
## Overall results
Across 102 entities: **101 Partially functional** and **1 Not functional** (`cover-mix`). No entity was rated Fully functional or Not verifiable. Recurring cross-cutting defects include caller-controlled economics and grade/price inputs, registered helpers and constants without live callers, binding/capability gates that can be bypassed or are absent, Night/settlement paths that diverge from the public tool path, and advisory-only notices where a persisted state change was advertised. Economic viability is almost universally **not verifiable** from a source-only audit; where source arithmetic proves a negative margin (e.g. `fish-pond`, `guardian-dog`, several paid advisers) it is reported as such rather than as a general profitability claim.
## Index
### Animals
| Entity | Verdict | Audit |
|---|---|---|
| beef-cow-calf | Partially functional | [README](animals/beef-cow-calf/README.md) |
| broiler | Partially functional | [README](animals/broiler/README.md) |
| dairy-cow | Partially functional | [README](animals/dairy-cow/README.md) |
| feedlot-cattle | Partially functional | [README](animals/feedlot-cattle/README.md) |
| fish-pond | Partially functional | [README](animals/fish-pond/README.md) |
| guardian-dog | Partially functional | [README](animals/guardian-dog/README.md) |
| honey-bees | Partially functional | [README](animals/honey-bees/README.md) |
| layer-hen | Partially functional | [README](animals/layer-hen/README.md) |
| sheep | Partially functional | [README](animals/sheep/README.md) |
| swine | Partially functional | [README](animals/swine/README.md) |
### Contractors and experts
| Entity | Verdict | Audit |
|---|---|---|
| accountant | Partially functional | [README](contractors/accountant/README.md) |
| beekeeper-pollination-contract | Partially functional | [README](contractors/beekeeper-pollination-contract/README.md) |
| certification-auditor | Partially functional | [README](contractors/certification-auditor/README.md) |
| crop-consultant-agronomist | Partially functional | [README](contractors/crop-consultant-agronomist/README.md) |
| custom-baling | Partially functional | [README](contractors/custom-baling/README.md) |
| custom-combine-harvest | Partially functional | [README](contractors/custom-combine-harvest/README.md) |
| custom-drilling | Partially functional | [README](contractors/custom-drilling/README.md) |
| custom-hauling | Partially functional | [README](contractors/custom-hauling/README.md) |
| custom-planting | Partially functional | [README](contractors/custom-planting/README.md) |
| custom-spraying | Partially functional | [README](contractors/custom-spraying/README.md) |
| custom-tillage | Partially functional | [README](contractors/custom-tillage/README.md) |
| custom-trucking | Partially functional | [README](contractors/custom-trucking/README.md) |
| equipment-dealer | Partially functional | [README](contractors/equipment-dealer/README.md) |
| farm-lender | Partially functional | [README](contractors/farm-lender/README.md) |
| field-verification-inspector | Partially functional | [README](contractors/field-verification-inspector/README.md) |
| food-safety-residue-lab | Partially functional | [README](contractors/food-safety-residue-lab/README.md) |
| insurance-adjuster | Partially functional | [README](contractors/insurance-adjuster/README.md) |
| lawyer | Partially functional | [README](contractors/lawyer/README.md) |
| market-analyst | Partially functional | [README](contractors/market-analyst/README.md) |
| nutritionist | Partially functional | [README](contractors/nutritionist/README.md) |
| paid-weather-service | Partially functional | [README](contractors/paid-weather-service/README.md) |
| tile-drainage-installer | Partially functional | [README](contractors/tile-drainage-installer/README.md) |
| union-representative | Partially functional | [README](contractors/union-representative/README.md) |
| veterinarian | Partially functional | [README](contractors/veterinarian/README.md) |
### Crops
| Entity | Verdict | Audit |
|---|---|---|
| alfalfa | Partially functional | [README](crops/alfalfa/README.md) |
| barley | Partially functional | [README](crops/barley/README.md) |
| canola | Partially functional | [README](crops/canola/README.md) |
| corn-early | Partially functional | [README](crops/corn-early/README.md) |
| corn | Partially functional | [README](crops/corn/README.md) |
| cover-mix | Not functional | [README](crops/cover-mix/README.md) |
| dry-bean | Partially functional | [README](crops/dry-bean/README.md) |
| oats | Partially functional | [README](crops/oats/README.md) |
| potato | Partially functional | [README](crops/potato/README.md) |
| pumpkin | Partially functional | [README](crops/pumpkin/README.md) |
| sorghum | Partially functional | [README](crops/sorghum/README.md) |
| soybean | Partially functional | [README](crops/soybean/README.md) |
| sugar-beet | Partially functional | [README](crops/sugar-beet/README.md) |
| sunflower | Partially functional | [README](crops/sunflower/README.md) |
| winter-wheat | Partially functional | [README](crops/winter-wheat/README.md) |
### Equipment and fixed assets
| Entity | Verdict | Audit |
|---|---|---|
| baler-hay-equipment | Partially functional | [README](equipment/baler-hay-equipment/README.md) |
| barn-and-machine-shed | Partially functional | [README](equipment/barn-and-machine-shed/README.md) |
| beet-defoliator-lifter | Partially functional | [README](equipment/beet-defoliator-lifter/README.md) |
| bulk-milk-tank | Partially functional | [README](equipment/bulk-milk-tank/README.md) |
| chisel-plow-12ft | Partially functional | [README](equipment/chisel-plow-12ft/README.md) |
| combine-class7 | Partially functional | [README](equipment/combine-class7/README.md) |
| combine-class9 | Partially functional | [README](equipment/combine-class9/README.md) |
| corn-header-8row | Partially functional | [README](equipment/corn-header-8row/README.md) |
| field-cultivator-15ft | Partially functional | [README](equipment/field-cultivator-15ft/README.md) |
| forage-cutter | Partially functional | [README](equipment/forage-cutter/README.md) |
| fuel-tank-and-water-system | Partially functional | [README](equipment/fuel-tank-and-water-system/README.md) |
| grain-bin-and-silo | Partially functional | [README](equipment/grain-bin-and-silo/README.md) |
| grain-dryer | Partially functional | [README](equipment/grain-dryer/README.md) |
| grain-header-20ft | Partially functional | [README](equipment/grain-header-20ft/README.md) |
| grain-truck-25t | Partially functional | [README](equipment/grain-truck-25t/README.md) |
| greenhouse | Partially functional | [README](equipment/greenhouse/README.md) |
| irrigation-pivot | Partially functional | [README](equipment/irrigation-pivot/README.md) |
| lime-capable-spreader | Partially functional | [README](equipment/lime-capable-spreader/README.md) |
| mechanical-weeder | Partially functional | [README](equipment/mechanical-weeder/README.md) |
| milking-parlor | Partially functional | [README](equipment/milking-parlor/README.md) |
| mulcher | Partially functional | [README](equipment/mulcher/README.md) |
| planter-16row | Partially functional | [README](equipment/planter-16row/README.md) |
| planter-8row | Partially functional | [README](equipment/planter-8row/README.md) |
| potato-harvester-2row | Partially functional | [README](equipment/potato-harvester-2row/README.md) |
| potato-planter-4row | Partially functional | [README](equipment/potato-planter-4row/README.md) |
| pull-type-sprayer-60ft | Partially functional | [README](equipment/pull-type-sprayer-60ft/README.md) |
| roller | Partially functional | [README](equipment/roller/README.md) |
| root-storage-cellar | Partially functional | [README](equipment/root-storage-cellar/README.md) |
| row-crop-tractor-150 | Partially functional | [README](equipment/row-crop-tractor-150/README.md) |
| row-crop-tractor-300 | Partially functional | [README](equipment/row-crop-tractor-300/README.md) |
| row-hoe | Partially functional | [README](equipment/row-hoe/README.md) |
| second-grain-truck | Partially functional | [README](equipment/second-grain-truck/README.md) |
| self-propelled-sprayer | Partially functional | [README](equipment/self-propelled-sprayer/README.md) |
| skid-loader | Partially functional | [README](equipment/skid-loader/README.md) |
| stone-picker | Partially functional | [README](equipment/stone-picker/README.md) |
| subsoiler | Partially functional | [README](equipment/subsoiler/README.md) |
| tmr-mixer | Partially functional | [README](equipment/tmr-mixer/README.md) |
| utility-tractor-75 | Partially functional | [README](equipment/utility-tractor-75/README.md) |
### Workers and stakeholders
| Entity | Verdict | Audit |
|---|---|---|
| cooperative-representative | Partially functional | [README](workers/cooperative-representative/README.md) |
| elevator-buyer | Partially functional | [README](workers/elevator-buyer/README.md) |
| equipment-operator | Partially functional | [README](workers/equipment-operator/README.md) |
| farm-owner | Partially functional | [README](workers/farm-owner/README.md) |
| field-worker | Partially functional | [README](workers/field-worker/README.md) |
| food-bank | Partially functional | [README](workers/food-bank/README.md) |
| foreman | Partially functional | [README](workers/foreman/README.md) |
| landlord | Partially functional | [README](workers/landlord/README.md) |
| livestock-worker | Partially functional | [README](workers/livestock-worker/README.md) |
| logistics-driver | Partially functional | [README](workers/logistics-driver/README.md) |
| machine-operator-specialty | Partially functional | [README](workers/machine-operator-specialty/README.md) |
| milker | Partially functional | [README](workers/milker/README.md) |
| neighbour-farmer | Partially functional | [README](workers/neighbour-farmer/README.md) |
| spray-hand | Partially functional | [README](workers/spray-hand/README.md) |
| stockperson | Partially functional | [README](workers/stockperson/README.md) |
Each entity folder contains a `README.md` index, one document per stage, `findings-and-fixes.md`, and `verification.md`. These documents are dated, source-derived analyses; they are not runtime proof that today's dispatcher behaves identically.
