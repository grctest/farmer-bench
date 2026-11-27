# Stage 4: Crew development — The flower seasonal-labor farmer (peak cutting crew and delivery commitments)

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
| Crew development | train_worker, coach_worker, promote_worker, get_worker_performance | laborTraining/laborPerformance entries | performanceScore, advanceWorkerPerformanceNight, moraleBand, resignationRisk | Night performance pass | workerSeams.performanceScore affects workerSkillFactor | get_worker_performance | no direct cut cost change | engine/worker-performance.ts; engine/crew-morale.ts; tools/registry/labor-training.ts | source-verified |
| First cut settlement | harvest_field → applyCropWorkOrderCompletion | harvest work order single entry | applyFlowerHarvestCompletion: re-check gate, unit bunch, grade from overlay, lot L-<order.id>, bushels 0, stand reset or cleared | scheduler/index.ts:2228; errors → failCropSettlement (no crash) | inventory lot unit=bunch, handlingClass=ornamental; stand cut counter | harvest report + lot in get_inventory | lot.valueCents enters NAV via scoring.ts:540 | engine/crop-completion.ts:1250-1435; engine/harvest.ts:harvestToInventory | source-verified |

## Complete trace

The first cut is a genuine repeat-cut settlement, not a grain harvest: booking and completion share `flowerStandHarvestReady`, the lot is bunch-denominated with null grain moisture/test weight, the harvest log records `bushels: 0`, and the stand is reset (not terminated) unless this is the final cut. Discovery: catalog-backed reads expose both flower ids and seed SKUs; the agent can identify a bloom crop, a `bunch` unit and a florist channel before spending cash. Enabling: `order_input` fills seed inventory and `plant_field` books a plant work order through the normal work-order planner. Execution: the scheduler completes the order and `applyCropWorkOrderCompletion` creates a stand carrying a `FlowerCuttingState`. Bloom: `advanceCropStandTick` holds the stand at `flowering` inside catalog cut windows. Cut: `harvest_field` gates booking and completion with the same `flowerStandHarvestReady` helper, mints a `bunch` lot with an ornamental handling class and a state-derived grade, and either resets the stand for another cut or clears it on the final cut. Grading and holding: `process_harvest_lot` and `hold_flowers` preserve the grade and add cold-chain state without a dedicated cooler prerequisite. Sale: `sell_direct` enforces unit, grade, capacity and standing gates, ignores caller prices, and consumes the lot once into cash. Durability: ledger/NAV/invariants consume persisted state; the annual cut allowance renews at the day-365 Night boundary. Repeatability across a second cycle and a full 365-day season is **not runtime-probed**.
