# Stage 2: Separate IDs — The mixed flower + oilseed sunflower farmer (bunches and pounds)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

**Stage verdict:** Partially functional.

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass (source) | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`). |
| Reachable | Partial | catalog identity present but some persona prerequisite missing |
| Executed | Pass (source) | handler mutation traced to persisted state |
| Effective | Partial | generic path reaches state but persona-specific lever absent |
| Observable/recoverable | Partial | generic observation only |
| Settled/durable | Pass (source) | Ledger posting is `postLedgerEntry` (`engine/ledger.ts`); NAV counts every inventory lot through `lot.valueCents` (`engine/scoring.ts:540-542`, `lotNavLines` in `scoring-nav-helpers.ts`). `assertStateInvariants` enforces flower cut-ledger shape and bounds (`engine/state/invariants.ts:894-927`); `assertHistoryAndGradedLots` (`engine/state/invariants-extra.ts:1910`) has no flower-specific branch, and `engine/state/nav.ts` has no dedicated flower NAV bucket (generic lot value covers it). |
| Repeatable/economical | Not verifiable | no runtime probe |

## Evidence matrix

| Item | Public tool/action | Registration & availability | Handler / engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Separate crop/lot identity | get_fields, get_variety_ranking, plant_field, harvest_field | CROP_IDS + observability entries | cut_flowers vs sunflower_flowers distinct stands; oilseed sunflower base price lb | generic | lot productId + unit distinguish bunch vs lb/bu | get_inventory shows units | NAV sums both lot sets | catalog/schemas.ts:43-61; catalog/data/crops/*.json; catalog/data/products/seed.json | source-verified |
| Plant a flower stand | plant_field with crop=cut_flowers|sunflower_flowers, fieldId, seedUnits | REQUIRED_TOOL_ARGS plant_field registry.ts:266; field-work entry | registry-work-order-planting creates plant work order; seed inventory consumed at :354-378; applyCropWorkOrderCompletion creates stand with flowerCutting at crop-completion.ts:1004,1040 | scheduler/index.ts:2228 completes order with try/catch → failCropSettlement | stand.flowerCutting persisted; invariants.ts:894-927 | work-order status/alerts | seed cost and establishment posting in completion | tools/registry-work-order-planting.ts; engine/crop-completion.ts:994-1050; engine/phenology.ts:createCropStand | source-verified |

## Complete trace

Establishment uses the same `order_input` → `plant_field` → work-order → `createCropStand` chain as food crops, with the flower cutting plan copied from the catalog into `stand.flowerCutting` at planting. A plug/transplant route does not exist for flowers (see NO_TRANSPLANT). Discovery: catalog-backed reads expose both flower ids and seed SKUs; the agent can identify a bloom crop, a `bunch` unit and a florist channel before spending cash. Enabling: `order_input` fills seed inventory and `plant_field` books a plant work order through the normal work-order planner. Execution: the scheduler completes the order and `applyCropWorkOrderCompletion` creates a stand carrying a `FlowerCuttingState`. Bloom: `advanceCropStandTick` holds the stand at `flowering` inside catalog cut windows. Cut: `harvest_field` gates booking and completion with the same `flowerStandHarvestReady` helper, mints a `bunch` lot with an ornamental handling class and a state-derived grade, and either resets the stand for another cut or clears it on the final cut. Grading and holding: `process_harvest_lot` and `hold_flowers` preserve the grade and add cold-chain state without a dedicated cooler prerequisite. Sale: `sell_direct` enforces unit, grade, capacity and standing gates, ignores caller prices, and consumes the lot once into cash. Durability: ledger/NAV/invariants consume persisted state; the annual cut allowance renews at the day-365 Night boundary. Repeatability across a second cycle and a full 365-day season is **not runtime-probed**.
