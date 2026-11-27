# Stage 6: Lot IDs and no bushel fallback — The flower-zone specialist farmer (per-zone cuts and lot integrity)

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
| Per-zone cut & lot | harvest_field with zone scope | registry-work-order-harvest.ts:593 planHarvestFanout | harvestZone shares flowerStandHarvestReady (crop-zones.ts:652-668); lot unit bunch, grade state-derived, cut counter +1 | crop-zone-commit.ts:375 | per-zone cut counter, unique lot, field rollup | zone detail; no dedicated flower zone alert | lot value in NAV | engine/crop-zones.ts:916-1070,1135; engine/zone-fanout.ts:190 | source-verified |
| Florist direct sale | sell_direct(channel=florist_direct|flower_cull, crop, qty, lotId) | market-channels.ts:335 | unit/grade/capacity gates; settledLotPriceCents; sellSpotLot cash; ignored price/grade args | Night settlement reconciles receivables | inventory decremented once; directSales counter | get_market_standing; nextStanding; remainingCapacity | cash + crop_sales ledger; labour charged | tools/registry/market-channels.ts:335,463,540,697,700,933; engine/markets.ts:794-925 | source-verified |
| Bunch vs pound inventory | harvest_field; process_harvest_lot | single entries | harvestToInventory unit bunch for flowers; oilseed lb/bu path separate; bushelOnlyLotBlock rejects ornamental lots | Night | lot.unit integer and distinct | get_inventory units | NAV by lot.valueCents | engine/harvest.ts; engine/market-sale-paths.ts:38-60; engine/storage-logistics.ts:consumeInventoryQuantity | source-verified |

## Complete trace

Grading and cooling are live but generic-capital: `flower_grading` is a registered postharvest line that preserves the persisted florist grade, and `hold_flowers` stamps catalog-derived cold-chain state. There is no dedicated flower cooler asset and no flower-specific storage invariant. Discovery: catalog-backed reads expose both flower ids and seed SKUs; the agent can identify a bloom crop, a `bunch` unit and a florist channel before spending cash. Enabling: `order_input` fills seed inventory and `plant_field` books a plant work order through the normal work-order planner. Execution: the scheduler completes the order and `applyCropWorkOrderCompletion` creates a stand carrying a `FlowerCuttingState`. Bloom: `advanceCropStandTick` holds the stand at `flowering` inside catalog cut windows. Cut: `harvest_field` gates booking and completion with the same `flowerStandHarvestReady` helper, mints a `bunch` lot with an ornamental handling class and a state-derived grade, and either resets the stand for another cut or clears it on the final cut. Grading and holding: `process_harvest_lot` and `hold_flowers` preserve the grade and add cold-chain state without a dedicated cooler prerequisite. Sale: `sell_direct` enforces unit, grade, capacity and standing gates, ignores caller prices, and consumes the lot once into cash. Durability: ledger/NAV/invariants consume persisted state; the annual cut allowance renews at the day-365 Night boundary. Repeatability across a second cycle and a full 365-day season is **not runtime-probed**.
