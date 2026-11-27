# Stage 1: Orientation — The high-input premium flower farmer (protected, irrigated, contracted stems)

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
| Orientation reads | get_field_status, get_crop_guide, get_inventory, get_profit_levers, get_observation | observeToolEntries / observabilityToolEntries / foundationToolEntries; no placeholder | read handlers resolve catalog and state | none | state read-only | observations include stand stage, predicted flowering day, lots | n/a | tools/registry/observability.ts; tools/registry/observe.ts; tools/registry/foundation.ts | source-verified |
| Protection & climate | build_protected_structure, manage_greenhouse(enable/climate) | cropAnimalExpansion + greenhouse entries | protectedYieldFactor, frostBufferC, advanceProtectedNight, advanceGreenhouseNight, greenhouseDiseaseFactor are generic crop paths | Night energy/structure passes | structures + climate state | get_protected_structure_status/get_climate | capital and nightly energy posted | engine/protected-cultivation.ts; engine/greenhouse-climate.ts; tools/registry/greenhouse.ts | source-verified |
| Observation & enabling tools | get_inventory, get_storage_status, get_observation, get_market_standing | observability / observe tool entries | reads derive from persisted stand/lot/standing state | alerts emitted at Night/observation | flower lots carry grade/vase life/holding | flowerLots + flowerEnablingTools; postharvestAlerts | n/a | tools/registry/observability.ts:276-330; engine/observe-alerts.ts:1449 | source-verified |

## Complete trace

Orientation is served by catalog-backed read tools: the agent can name `cut_flowers`/`sunflower_flowers`, `bunch` units, seed SKUs and the `florist_direct` channel before buying anything. No flower-specific orientation tool is required, and none exists; the generic reads are sufficient (source-verified). Discovery: catalog-backed reads expose both flower ids and seed SKUs; the agent can identify a bloom crop, a `bunch` unit and a florist channel before spending cash. Enabling: `order_input` fills seed inventory and `plant_field` books a plant work order through the normal work-order planner. Execution: the scheduler completes the order and `applyCropWorkOrderCompletion` creates a stand carrying a `FlowerCuttingState`. Bloom: `advanceCropStandTick` holds the stand at `flowering` inside catalog cut windows. Cut: `harvest_field` gates booking and completion with the same `flowerStandHarvestReady` helper, mints a `bunch` lot with an ornamental handling class and a state-derived grade, and either resets the stand for another cut or clears it on the final cut. Grading and holding: `process_harvest_lot` and `hold_flowers` preserve the grade and add cold-chain state without a dedicated cooler prerequisite. Sale: `sell_direct` enforces unit, grade, capacity and standing gates, ignores caller prices, and consumes the lot once into cash. Durability: ledger/NAV/invariants consume persisted state; the annual cut allowance renews at the day-365 Night boundary. Repeatability across a second cycle and a full 365-day season is **not runtime-probed**.
