# Verification — `cut_flowers` source audit

## Read (design docs first)

- Every non-test Markdown file directly under `lat.md/` was enumerated; the audit
  read in full the focused set: `flowers.md`, `crops.md`, `crop-operations.md`,
  `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`,
  `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`,
  `enterprise-economics.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`,
  `tools.md`, `lat.md`, plus root `README.md` and `CHANGELOG.md`.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/`
  were not used to establish current status.
- Prompt read in full: `prompts/plan-prompt/crops-16-cut-flowers.md`.
- Prior report in this folder read as a historical lead only; its claims were
  re-derived from current source before being accepted or superseded.

## Source files inspected (non-exhaustive anchors)

- Catalog/identity: `catalog/schemas.ts#CROP_IDS/#FLOWER_CROP_IDS`,
  `catalog/crops.ts#loadCropCatalog/#findCropDefinition`,
  `catalog/data/crops/cut_flowers.json`, `catalog/seed-populations.ts#168`,
  `catalog/data/products/seed.json#246/#278`, `catalog/data/varieties/varieties.json#95`,
  `catalog/data/grain-handling.json#292`, `catalog/data/equipment.json#749`.
- Contract/quality/cut: `engine/flower-contract.ts` (whole), `engine/flower-quality.ts`
  (whole), `engine/phenology.ts#gddForDay/#stageForGdd/#stageForStandGdd/#
  advanceCropStandTick/#flowerCutCycleForYear/#flowerStandHarvestReady`.
- Settlement: `engine/crop-completion.ts#applyPlantCompletion/#applyFlowerHarvestCompletion/
  #applyCropWorkOrderCompletion`, `engine/crop-zones.ts#harvestZone/#
  assertFlowerCutRolloverReplay`, `engine/harvest.ts#harvestToInventory`,
  `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest/#applyCropNutrientUptake`,
  `engine/nutrient-demand.ts` flower rows, `engine/crop-quality.ts#
  ROTATION_INTERVAL_YEARS/#ROTATION_PATHOGEN_HOST_GROUPS/#rotationPathogenPressure/
  #advanceStoredCropQuality`.
- Cooler/market: `engine/infrastructure-assets.ts#flowerCoolingGate/#
  flowerCoolerCapacityGate/#flowerLotHoldingFailed/#FLOWER_COOLER_BUILD_SPEC`,
  `tools/registry/storage.ts#holdFlowers`, `engine/grade-discounts.ts#GRADE_DISCOUNTS`,
  `engine/market-sale-paths.ts#settledLotPriceCents/#GRADE_DISCOUNTS`,
  `engine/markets.ts#DEFAULT_PRICE_PROFILES.cut_flowers`,
  `catalog/data/markets/markets.json#florist_direct/#flower_cull`,
  `tools/registry/market-channels.ts#sell_direct`, `tools/registry/diversification.ts#
  settle_florist_demand`, `engine/flower-enterprise.ts` (whole).
- Scheduler/observe/invariants: `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`,
  `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`,
  `engine/scheduler/machine-capability.ts#863-899`, `engine/scheduler/capacity.ts#
  HAND_HARVEST_LABOUR`, `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`,
  `tools/registry/observability.ts#getCropGuide/#getFieldStatus`,
  `engine/observe-views.ts#3395-3412`, `engine/observe-alerts.ts`,
  `engine/state/invariants.ts#1138-1177`, `engine/flower-enterprise.ts#
  advanceFlowerEnterpriseNight`.
- Units: `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY=1.8`,
  `catalog/crops.ts` GDD-unit note.

## Configuration recorded for evidence

- Fixed seed `1` (declared, not probed), ruleset `realism_v1`, canonical opening
  `standard`, horizon `365` days. These are the persona parameters; no attempt was
  executed, so they do not constitute runtime evidence.

## Evidence classes used

- **source-verified** — derived from current files/symbols and source arithmetic in this run.
- **committed-artifact** — dated catalog/golden files; read for identity and magnitudes,
  not treated as proof of current runtime behaviour.
- **historical** — prior report claims, retained only as leads.
- **runtime-probed** — none.

## Explicitly not performed

- No `bun test`, `npm test`, check chain, CI check or harness (operator prohibition).
- No fixed-seed public-dispatcher probe (requires explicit operator authorization;
  none given). Runtime behaviour was not re-probed.
- No live model provider / LLM API call.
- No modification to source, tests, catalogs, config, or `lat.md/` — only the report
  markdown files in `prompt_results/entity-readiness/crops/cut-flowers/` were written.

## Result

- Overall **Partially functional**; technical support and economic viability reported
  separately.
- Source arithmetic establishes real defects (dead `cut_flowers` operation/specialty,
  zero rain damage at cut, absent final-planting/rotation-interval rows, undiscosed
  cut windows, a below-acre florist demand cap). It does **not** prove runtime success
  or profitability.
- No Critical or money-mint defect found: grade and price are persisted/engine-derived,
  cull cannot be relabelled to a premium florist grade, bushel-only paths reject bunches,
  the cut ledger is invariant-checked, and the flower cutter is enforced as a crop-scoped
  implement at machine binding.
