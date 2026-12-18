# Verification — pumpkin

## What was read

- `prompts/plan-prompt/crops-09-pumpkin.md` in full.
- All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and
  `lat.md/.cache/**`), with emphasis on `crops.md`, `crop-operations.md`,
  `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`,
  `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root
  `README.md` and `CHANGELOG.md`.
- Current source symbols (representative, not exhaustive):
  - `catalog/data/crops/pumpkin.json`, `catalog/data/grain-handling.json`,
    `catalog/data/markets/markets.json`, `catalog/crops.ts#loadCropCatalog`,
    `catalog/schemas.ts#CROP_IDS`, `catalog/seed-populations.ts#seedPopulationForCrop`.
  - `engine/timing-curves.ts#PLANTING_SLOPES`/`FINAL_PLANTING_DAYS`/
    `CONTRACT_GATED_CROPS`/`CONTRACT_SALE_STRICT_CROPS`/`contractSettlementMode`/
    `contractSaleMode`/`CONTRACT_FALLBACK_FACTOR`/`FINAL_PLANTING_VOID_FACTOR`.
  - `engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY`/`CROP_POLLINATION`/
    `pollinationFactor`; `engine/agronomy-field-weather.ts#canonicalPollinationFactor`;
    `engine/crop-completion-harvest.ts` (pollination, bee hazard, frost, grade, lot).
  - `engine/yield.ts#WATER_STRESS_KY`/`waterStressCropIdFor`/
    `etDeficitYieldFactor`; `engine/agronomy.ts#etWaterQualityFactor`/
    `waterStressKyDiagnostics`.
  - `engine/crop-quality.ts#produceHoldingLoss`/`PUMPKIN_CHILLING_INJURY_MAX_C`/
    `advanceStoredCropQuality`/`ROTATION_INTERVAL_YEARS`/`harvestQualityOverlay`;
    `engine/grade-discounts.ts#GRADE_DISCOUNTS`;
    `engine/market-sale-paths.ts#settledLotPriceCents`/`contractSaleRefusal`/
    `refusedSaleDisposal`; `engine/food-safety.ts#refusedLotDisposal`.
  - `engine/harvest.ts#harvestToInventory`, `engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR`,
    `tools/registry-work-order-harvest.ts` (crew bind), `tools/registry/storage.ts#hold_produce`.
  - `tools/registry.ts#TOOL_REGISTRY`/`availableToolsForState`/`exportToolSchemas`,
    `tools/registry/observability.ts#get_field_status`/`get_crop_guide`,
    `engine/tick.ts#runTick`, `engine/observe.ts#buildObservation`,
    `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`,
    `engine/state/invariants.ts#assertStateInvariants`.
- Prior report in this folder (README/findings/stages/verification) — used **only**
  as a historical lead. The per-stage documents are re-derived from current source.

## Configuration

Seed `1` (declared, not replayed); ruleset `realism_v1`; canonical `standard`
opening; 365-day horizon. Runtime behavior **not re-probed** — no fixed-seed
dispatcher probe was authorized, so no claim of dispatcher/state success is made.

## Evidence classes used

- **source-verified** — current source file/symbol read in this audit.
- **committed-artifact** — a checked-in constant/config/catalog value or prior
  published artifact (dated, not proof of today's runtime).
- **historical** — prior-report claim, explicitly not used to establish current status.
- **runtime-probed** — none.

## What was NOT done

- No `bun test`, `npm test`, harness, check chain or CI.
- No live model provider / LLM API call.
- No subagents or delegated helpers.
- No source, test, catalog, config or `lat.md/` modification.
- No dispatcher probe; no claim that a 365-day run reached terminal state.

## Result

Overall **Partially functional**. Technical support is source-live for the
pumpkin identity, soil/rotation, strongest-pollination effect, hand-harvest
labour binding, produce grading, 7–14 day cool holding with sub-10 °C chilling
injury, contract-gated sale refusal, refused-lot disposal, and tick/NAV/invariant
settlement. Source-verified open items: PU-07 (High, misleading no-contract
fallback), PU-02 (Medium, missing stage-aware pumpkin Ky), and five Low items.
Economic viability is **not established**; no runtime probe and no fixed-seed
pumpkin economics lane were performed.
