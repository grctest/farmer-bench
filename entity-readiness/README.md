# FarmBench individual-entity readiness audits
This index covers the 210 standalone entity audits defined by [`plan-prompt/`](../plan-prompt/README.md). Each audit asks whether **one** crop, animal, land parcel, water source, infrastructure asset, perennial block, automation/energy asset, pest, manure facility, processing line, financial instrument, input product, certification, worker/stakeholder, machine, contractor or advice source is simulated end to end — exposed, reachable, executed, effective, observable and recoverable, settled and durable, and repeatable and economical — under the shared current-source audit contract.
## Method (shared by every audit)
Source-first: all non-test `lat.md/*.md` plus root `README.md` and `CHANGELOG.md` were read first, then current `src/` was traced from `TOOL_REGISTRY` through `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`, handler, engine mutation, scheduler/Night, observation, ledger/scoring and invariants. Prior audits were consulted only as leads, never as current-status evidence. Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. No `bun test`, full check chain, dispatcher probe or live provider was run, so no audit claims runtime success. Findings are ranked Critical/High/Medium/Low with an exact file/symbol fix and positive and negative regression scenarios. Technical support and economic viability are reported separately. The audits are read-only: no source, test, catalog, configuration or `lat.md/` file was modified.
## Overall results
Across the original 102 entities: **101 Partially functional** and **1 Not functional** (`cover-mix`). Across the 108 added entities: **102 Partially functional** and **6 Not functional** (`strawberry-planting`, `postharvest-lines`, `organic`, `welfare-certified`, `grass-fed`, `pollinator-friendly`). No entity was rated Fully functional or Not verifiable. Recurring cross-cutting defects include caller-controlled economics and grade/price inputs, registered helpers and constants without live callers, binding/capability gates that can be bypassed or are absent, Night/settlement paths that diverge from the public tool path, and advisory-only notices where a persisted state change was advertised. Economic viability is almost universally **not verifiable** from a source-only audit; where source arithmetic proves a negative margin (e.g. `fish-pond`, `guardian-dog`, several paid advisers) it is reported as such rather than as a general profitability claim.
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
### Land and soil
| Entity | Verdict | Audit |
|---|---|---|
| home-place-40 | Partially functional | [README](land/home-place-40/README.md) |
### Land and soil
| Entity | Verdict | Audit |
|---|---|---|
| river-bottom-80 | Partially functional | [README](land/river-bottom-80/README.md) |
### Land and soil
| Entity | Verdict | Audit |
|---|---|---|
| hill-quarter-160 | Partially functional | [README](land/hill-quarter-160/README.md) |
### Land and soil
| Entity | Verdict | Audit |
|---|---|---|
| irrigated-120 | Partially functional | [README](land/irrigated-120/README.md) |
### Land and soil
| Entity | Verdict | Audit |
|---|---|---|
| crp-ready-strip-35 | Partially functional | [README](land/crp-ready-strip-35/README.md) |
### Land and soil
| Entity | Verdict | Audit |
|---|---|---|
| dads-place-240 | Partially functional | [README](land/dads-place-240/README.md) |
### Land and soil
| Entity | Verdict | Audit |
|---|---|---|
| field-zones | Partially functional | [README](land/field-zones/README.md) |
### Land and soil
| Entity | Verdict | Audit |
|---|---|---|
| field-rotation-history | Partially functional | [README](land/field-rotation-history/README.md) |
### Water and drainage
| Entity | Verdict | Audit |
|---|---|---|
| domestic-well | Partially functional | [README](water/domestic-well/README.md) |
### Water and drainage
| Entity | Verdict | Audit |
|---|---|---|
| river-surface-right | Partially functional | [README](water/river-surface-right/README.md) |
### Water and drainage
| Entity | Verdict | Audit |
|---|---|---|
| water-right-acquisition | Partially functional | [README](water/water-right-acquisition/README.md) |
### Water and drainage
| Entity | Verdict | Audit |
|---|---|---|
| irrigation-window-and-energy | Partially functional | [README](water/irrigation-window-and-energy/README.md) |
### Water and drainage
| Entity | Verdict | Audit |
|---|---|---|
| frost-and-winterisation | Partially functional | [README](water/frost-and-winterisation/README.md) |
### Water and drainage
| Entity | Verdict | Audit |
|---|---|---|
| tile-drainage-system | Partially functional | [README](water/tile-drainage-system/README.md) |
### Infrastructure
| Entity | Verdict | Audit |
|---|---|---|
| ditch | Partially functional | [README](infrastructure/ditch/README.md) |
### Infrastructure
| Entity | Verdict | Audit |
|---|---|---|
| culvert | Partially functional | [README](infrastructure/culvert/README.md) |
### Infrastructure
| Entity | Verdict | Audit |
|---|---|---|
| lane | Partially functional | [README](infrastructure/lane/README.md) |
### Infrastructure
| Entity | Verdict | Audit |
|---|---|---|
| field-entrance | Partially functional | [README](infrastructure/field-entrance/README.md) |
### Infrastructure
| Entity | Verdict | Audit |
|---|---|---|
| fence | Partially functional | [README](infrastructure/fence/README.md) |
### Infrastructure
| Entity | Verdict | Audit |
|---|---|---|
| gate | Partially functional | [README](infrastructure/gate/README.md) |
### Infrastructure
| Entity | Verdict | Audit |
|---|---|---|
| pump | Partially functional | [README](infrastructure/pump/README.md) |
### Infrastructure
| Entity | Verdict | Audit |
|---|---|---|
| generator | Partially functional | [README](infrastructure/generator/README.md) |
### Perennial blocks
| Entity | Verdict | Audit |
|---|---|---|
| apple-orchard | Partially functional | [README](perennial/apple-orchard/README.md) |
### Perennial blocks
| Entity | Verdict | Audit |
|---|---|---|
| vineyard-grape | Partially functional | [README](perennial/vineyard-grape/README.md) |
### Perennial blocks
| Entity | Verdict | Audit |
|---|---|---|
| peach-orchard | Partially functional | [README](perennial/peach-orchard/README.md) |
### Perennial blocks
| Entity | Verdict | Audit |
|---|---|---|
| cherry-orchard | Partially functional | [README](perennial/cherry-orchard/README.md) |
### Perennial blocks
| Entity | Verdict | Audit |
|---|---|---|
| strawberry-planting | Not functional | [README](perennial/strawberry-planting/README.md) |
### Automation assets
| Entity | Verdict | Audit |
|---|---|---|
| auto-feeder | Partially functional | [README](automation/auto-feeder/README.md) |
### Automation assets
| Entity | Verdict | Audit |
|---|---|---|
| robotic-milker | Partially functional | [README](automation/robotic-milker/README.md) |
### Automation assets
| Entity | Verdict | Audit |
|---|---|---|
| auto-scraper | Partially functional | [README](automation/auto-scraper/README.md) |
### Automation assets
| Entity | Verdict | Audit |
|---|---|---|
| ventilation-controller | Partially functional | [README](automation/ventilation-controller/README.md) |
### Automation assets
| Entity | Verdict | Audit |
|---|---|---|
| irrigation-controller | Partially functional | [README](automation/irrigation-controller/README.md) |
### Automation assets
| Entity | Verdict | Audit |
|---|---|---|
| grain-dryer-controller | Partially functional | [README](automation/grain-dryer-controller/README.md) |
### Automation assets
| Entity | Verdict | Audit |
|---|---|---|
| egg-collector | Partially functional | [README](automation/egg-collector/README.md) |
### Automation assets
| Entity | Verdict | Audit |
|---|---|---|
| generator-auto-transfer | Partially functional | [README](automation/generator-auto-transfer/README.md) |
### Automation assets
| Entity | Verdict | Audit |
|---|---|---|
| security-camera | Partially functional | [README](automation/security-camera/README.md) |
### Energy
| Entity | Verdict | Audit |
|---|---|---|
| solar-array | Partially functional | [README](energy/solar-array/README.md) |
### Energy
| Entity | Verdict | Audit |
|---|---|---|
| wind-turbine | Partially functional | [README](energy/wind-turbine/README.md) |
### Energy
| Entity | Verdict | Audit |
|---|---|---|
| biogas-digester | Partially functional | [README](energy/biogas-digester/README.md) |
### Energy
| Entity | Verdict | Audit |
|---|---|---|
| power-export-meter | Partially functional | [README](energy/power-export-meter/README.md) |
### Pests and diseases
| Entity | Verdict | Audit |
|---|---|---|
| corn-rootworm | Partially functional | [README](pests/corn-rootworm/README.md) |
### Pests and diseases
| Entity | Verdict | Audit |
|---|---|---|
| soybean-aphid | Partially functional | [README](pests/soybean-aphid/README.md) |
### Pests and diseases
| Entity | Verdict | Audit |
|---|---|---|
| gray-leaf-spot | Partially functional | [README](pests/gray-leaf-spot/README.md) |
### Pests and diseases
| Entity | Verdict | Audit |
|---|---|---|
| white-mould | Partially functional | [README](pests/white-mould/README.md) |
### Pests and diseases
| Entity | Verdict | Audit |
|---|---|---|
| fusarium-head-blight | Partially functional | [README](pests/fusarium-head-blight/README.md) |
### Pests and diseases
| Entity | Verdict | Audit |
|---|---|---|
| potato-late-blight | Partially functional | [README](pests/potato-late-blight/README.md) |
### Pests and diseases
| Entity | Verdict | Audit |
|---|---|---|
| potato-provisional-diseases | Partially functional | [README](pests/potato-provisional-diseases/README.md) |
### Pests and diseases
| Entity | Verdict | Audit |
|---|---|---|
| waterhemp | Partially functional | [README](pests/waterhemp/README.md) |
### Pests and diseases
| Entity | Verdict | Audit |
|---|---|---|
| dry-bean-sclerotinia | Partially functional | [README](pests/dry-bean-sclerotinia/README.md) |
### Beneficial insects
| Entity | Verdict | Audit |
|---|---|---|
| lady-beetle | Partially functional | [README](beneficials/lady-beetle/README.md) |
### Beneficial insects
| Entity | Verdict | Audit |
|---|---|---|
| lacewing | Partially functional | [README](beneficials/lacewing/README.md) |
### Beneficial insects
| Entity | Verdict | Audit |
|---|---|---|
| parasitic-wasp | Partially functional | [README](beneficials/parasitic-wasp/README.md) |
### Beneficial insects
| Entity | Verdict | Audit |
|---|---|---|
| predatory-mite | Partially functional | [README](beneficials/predatory-mite/README.md) |
### Vertebrate pests
| Entity | Verdict | Audit |
|---|---|---|
| deer | Partially functional | [README](wildlife/deer/README.md) |
### Vertebrate pests
| Entity | Verdict | Audit |
|---|---|---|
| goose | Partially functional | [README](wildlife/goose/README.md) |
### Vertebrate pests
| Entity | Verdict | Audit |
|---|---|---|
| crow | Partially functional | [README](wildlife/crow/README.md) |
### Vertebrate pests
| Entity | Verdict | Audit |
|---|---|---|
| vole | Partially functional | [README](wildlife/vole/README.md) |
### Vertebrate pests
| Entity | Verdict | Audit |
|---|---|---|
| rabbit | Partially functional | [README](wildlife/rabbit/README.md) |
### Weeds and resistance
| Entity | Verdict | Audit |
|---|---|---|
| weed-seedbank | Partially functional | [README](weeds/weed-seedbank/README.md) |
### Weeds and resistance
| Entity | Verdict | Audit |
|---|---|---|
| herbicide-carryover | Partially functional | [README](weeds/herbicide-carryover/README.md) |
### Weeds and resistance
| Entity | Verdict | Audit |
|---|---|---|
| weed-resistance | Partially functional | [README](weeds/weed-resistance/README.md) |
### Manure and waste
| Entity | Verdict | Audit |
|---|---|---|
| pit | Partially functional | [README](manure/pit/README.md) |
### Manure and waste
| Entity | Verdict | Audit |
|---|---|---|
| lagoon | Partially functional | [README](manure/lagoon/README.md) |
### Manure and waste
| Entity | Verdict | Audit |
|---|---|---|
| stockpile | Partially functional | [README](manure/stockpile/README.md) |
### Manure and waste
| Entity | Verdict | Audit |
|---|---|---|
| compost-windrow | Partially functional | [README](manure/compost-windrow/README.md) |
### Manure and waste
| Entity | Verdict | Audit |
|---|---|---|
| management-plan | Partially functional | [README](manure/management-plan/README.md) |
### Manure and waste
| Entity | Verdict | Audit |
|---|---|---|
| waste-duty | Partially functional | [README](manure/waste-duty/README.md) |
### Processing lines
| Entity | Verdict | Audit |
|---|---|---|
| cheese-line | Partially functional | [README](processing/cheese-line/README.md) |
### Processing lines
| Entity | Verdict | Audit |
|---|---|---|
| butter-line | Partially functional | [README](processing/butter-line/README.md) |
### Processing lines
| Entity | Verdict | Audit |
|---|---|---|
| canning-line | Partially functional | [README](processing/canning-line/README.md) |
### Processing lines
| Entity | Verdict | Audit |
|---|---|---|
| freezing-line | Partially functional | [README](processing/freezing-line/README.md) |
### Processing lines
| Entity | Verdict | Audit |
|---|---|---|
| curing-line | Partially functional | [README](processing/curing-line/README.md) |
### Processing lines
| Entity | Verdict | Audit |
|---|---|---|
| postharvest-lines | Not functional | [README](processing/postharvest-lines/README.md) |
### Financial instruments
| Entity | Verdict | Audit |
|---|---|---|
| operating-line | Partially functional | [README](finance/operating-line/README.md) |
### Financial instruments
| Entity | Verdict | Audit |
|---|---|---|
| term-loan | Partially functional | [README](finance/term-loan/README.md) |
### Financial instruments
| Entity | Verdict | Audit |
|---|---|---|
| crop-insurance-policy | Partially functional | [README](finance/crop-insurance-policy/README.md) |
### Financial instruments
| Entity | Verdict | Audit |
|---|---|---|
| option-position | Partially functional | [README](finance/option-position/README.md) |
### Financial instruments
| Entity | Verdict | Audit |
|---|---|---|
| futures-position | Partially functional | [README](finance/futures-position/README.md) |
### Financial instruments
| Entity | Verdict | Audit |
|---|---|---|
| forward-marketing-contract | Partially functional | [README](finance/forward-marketing-contract/README.md) |
### Financial instruments
| Entity | Verdict | Audit |
|---|---|---|
| collateral-lien | Partially functional | [README](finance/collateral-lien/README.md) |
### Input products
| Entity | Verdict | Audit |
|---|---|---|
| nitrogen-fertilizer | Partially functional | [README](inputs/nitrogen-fertilizer/README.md) |
### Input products
| Entity | Verdict | Audit |
|---|---|---|
| phosphate-potash | Partially functional | [README](inputs/phosphate-potash/README.md) |
### Input products
| Entity | Verdict | Audit |
|---|---|---|
| lime | Partially functional | [README](inputs/lime/README.md) |
### Input products
| Entity | Verdict | Audit |
|---|---|---|
| compost | Partially functional | [README](inputs/compost/README.md) |
### Input products
| Entity | Verdict | Audit |
|---|---|---|
| biochar | Partially functional | [README](inputs/biochar/README.md) |
### Input products
| Entity | Verdict | Audit |
|---|---|---|
| biologicals | Partially functional | [README](inputs/biologicals/README.md) |
### Input products
| Entity | Verdict | Audit |
|---|---|---|
| seed-and-varieties | Partially functional | [README](inputs/seed-and-varieties/README.md) |
### Input products
| Entity | Verdict | Audit |
|---|---|---|
| crop-protection | Partially functional | [README](inputs/crop-protection/README.md) |
### Certifications
| Entity | Verdict | Audit |
|---|---|---|
| organic | Not functional | [README](certifications/organic/README.md) |
### Certifications
| Entity | Verdict | Audit |
|---|---|---|
| organic-transitional | Partially functional | [README](certifications/organic-transitional/README.md) |
### Certifications
| Entity | Verdict | Audit |
|---|---|---|
| welfare-certified | Not functional | [README](certifications/welfare-certified/README.md) |
### Certifications
| Entity | Verdict | Audit |
|---|---|---|
| grass-fed | Not functional | [README](certifications/grass-fed/README.md) |
### Certifications
| Entity | Verdict | Audit |
|---|---|---|
| local-csa | Partially functional | [README](certifications/local-csa/README.md) |
### Certifications
| Entity | Verdict | Audit |
|---|---|---|
| pollinator-friendly | Not functional | [README](certifications/pollinator-friendly/README.md) |
### FSA programs
| Entity | Verdict | Audit |
|---|---|---|
| fsa-arc-plc | Partially functional | [README](programs/fsa-arc-plc/README.md) |
### FSA programs
| Entity | Verdict | Audit |
|---|---|---|
| crp | Partially functional | [README](programs/crp/README.md) |
### Skid-loader attachments
| Entity | Verdict | Audit |
|---|---|---|
| skid-loader-bucket | Partially functional | [README](equipment/skid-loader-bucket/README.md) |
### Skid-loader attachments
| Entity | Verdict | Audit |
|---|---|---|
| skid-loader-blade | Partially functional | [README](equipment/skid-loader-blade/README.md) |
### Skid-loader attachments
| Entity | Verdict | Audit |
|---|---|---|
| skid-loader-forks | Partially functional | [README](equipment/skid-loader-forks/README.md) |
### Added stakeholders
| Entity | Verdict | Audit |
|---|---|---|
| neighbour-orchard | Partially functional | [README](workers/neighbour-orchard/README.md) |
### Added stakeholders
| Entity | Verdict | Audit |
|---|---|---|
| neighbour-creek | Partially functional | [README](workers/neighbour-creek/README.md) |
### Added stakeholders
| Entity | Verdict | Audit |
|---|---|---|
| neighbour-town | Partially functional | [README](workers/neighbour-town/README.md) |
### Added stakeholders
| Entity | Verdict | Audit |
|---|---|---|
| landlord-hansen | Partially functional | [README](workers/landlord-hansen/README.md) |
### Added stakeholders
| Entity | Verdict | Audit |
|---|---|---|
| processor | Partially functional | [README](workers/processor/README.md) |
### Added stakeholders
| Entity | Verdict | Audit |
|---|---|---|
| regulator | Partially functional | [README](workers/regulator/README.md) |
### Added stakeholders
| Entity | Verdict | Audit |
|---|---|---|
| input-supplier | Partially functional | [README](workers/input-supplier/README.md) |
### Free advice sources
| Entity | Verdict | Audit |
|---|---|---|
| neighbour-coffee | Partially functional | [README](contractors/neighbour-coffee/README.md) |
### Free advice sources
| Entity | Verdict | Audit |
|---|---|---|
| extension-bulletin | Partially functional | [README](contractors/extension-bulletin/README.md) |

Each entity folder contains a `README.md` index, one document per stage, `findings-and-fixes.md`, and `verification.md`. These documents are dated, source-derived analyses; they are not runtime proof that today's dispatcher behaves identically.
