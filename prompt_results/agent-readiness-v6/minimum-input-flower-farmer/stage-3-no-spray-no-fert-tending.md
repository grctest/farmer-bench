# Stage 3: No-spray / no-fert tending — The minimum-input flower farmer (low-cost cut-stem min/max)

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
| No-spray / no-fert inputs | scout_field + hand weeding; deliberately skip spray_field/fert orders | field-work entries; generated schemas admit crop/field args | fieldPestQuality and dailyQualityProduct derive from stand state; no input → stress in sensitivitiesForCrop | Night quality integration | cumulativeQuality / qualityHistory | field status alerts remain actionable | input spend saved; no input charge | engine/agronomy.ts:fieldPestQuality; engine/phenology.ts:dailyQualityProduct,745-746 | source-verified |
| Bloom stage & quality | scout_field, manage_greenhouse, release_beneficials; get_field_status | field-work / greenhouse entries registered | advanceCropStandTick holds flower stands at flowering (phenology.ts:616-625); dailyQualityProduct; harvestQualityOverlay flower branch crop-quality.ts:760-791 | Night tick advances GDD/quality | stage=flowering, cumulativeQuality, flowerCutting | floweringHotDays / predictedFloweringDay alerts (observe-alerts.ts:1041) | quality changes lot value at cut | engine/phenology.ts:131,443,616; engine/crop-quality.ts:760; engine/flower-quality.ts:53-116 | source-verified |
| Flowering-heat gate | no dedicated flower heat tool | n/a | floweringHeatGroup returns undefined for flower ids | Night heat rule skipped | no flower heat state | no flower heat alert | no heat yield haircut | engine/crop-zones.ts:1338-1372; engine/timing-curves.ts:595 | source-verified |

## Complete trace

Bloom is a first-class persisted stage: `advanceCropStandTick` holds a flower stand at `flowering` once 50% of maturity GDD accrues, and `harvestQualityOverlay` derives a florist grade from stand health. Dedicated flowering-heat pressure is absent for flower ids. Discovery: catalog-backed reads expose both flower ids and seed SKUs; the agent can identify a bloom crop, a `bunch` unit and a florist channel before spending cash. Enabling: `order_input` fills seed inventory and `plant_field` books a plant work order through the normal work-order planner. Execution: the scheduler completes the order and `applyCropWorkOrderCompletion` creates a stand carrying a `FlowerCuttingState`. Bloom: `advanceCropStandTick` holds the stand at `flowering` inside catalog cut windows. Cut: `harvest_field` gates booking and completion with the same `flowerStandHarvestReady` helper, mints a `bunch` lot with an ornamental handling class and a state-derived grade, and either resets the stand for another cut or clears it on the final cut. Grading and holding: `process_harvest_lot` and `hold_flowers` preserve the grade and add cold-chain state without a dedicated cooler prerequisite. Sale: `sell_direct` enforces unit, grade, capacity and standing gates, ignores caller prices, and consumes the lot once into cash. Durability: ledger/NAV/invariants consume persisted state; the annual cut allowance renews at the day-365 Night boundary. Repeatability across a second cycle and a full 365-day season is **not runtime-probed**.
