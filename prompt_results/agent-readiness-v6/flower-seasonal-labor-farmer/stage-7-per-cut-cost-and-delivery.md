# Stage 7: Per-cut cost and delivery commitments — The flower seasonal-labor farmer (peak cutting crew and delivery commitments)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

**Stage verdict:** Not functional.

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Fail | no registered tool/action for the persona-specific operation |
| Reachable | Fail | prerequisite identity/state cannot be created through public tools |
| Executed | N/A | no handler exists |
| Effective | Fail | no state variable changes |
| Observable/recoverable | Fail | no observation line |
| Settled/durable | N/A | nothing to settle |
| Repeatable/economical | Not verifiable | no path to repeat |

## Evidence matrix

| Item | Public tool/action | Registration & availability | Handler / engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| First cut settlement | harvest_field → applyCropWorkOrderCompletion | harvest work order single entry | applyFlowerHarvestCompletion: re-check gate, unit bunch, grade from overlay, lot L-<order.id>, bushels 0, stand reset or cleared | scheduler/index.ts:2228; errors → failCropSettlement (no crash) | inventory lot unit=bunch, handlingClass=ornamental; stand cut counter | harvest report + lot in get_inventory | lot.valueCents enters NAV via scoring.ts:540 | engine/crop-completion.ts:1250-1435; engine/harvest.ts:harvestToInventory | source-verified |
| Florist direct sale | sell_direct(channel=florist_direct|flower_cull, crop, qty, lotId) | market-channels.ts:335 | unit/grade/capacity gates; settledLotPriceCents; sellSpotLot cash; ignored price/grade args | Night settlement reconciles receivables | inventory decremented once; directSales counter | get_market_standing; nextStanding; remainingCapacity | cash + crop_sales ledger; labour charged | tools/registry/market-channels.ts:335,463,540,697,700,933; engine/markets.ts:794-925 | source-verified |
| Florist contract | sign_specialty_contract, file_specialty_document, settle_specialty_contract | specialtyMarketToolEntries registered | programme florist_recurring: bunch unit, grade/identity gates, shortfall pricing, caller args ignored | settleDueCollections / Night | signed contract with committedQuantity; settledLotIds | get_specialty_terms; delivery slot alerts | cash via postSpecialtySettlement | engine/specialty-contracts.ts:543,938-965; tools/registry/markets-specialty.ts:1151,1335 | source-verified |
| Schedule cutters | set_worker_schedule, delegate_work_order, workforce duty, bindRunnableCropWorkOrder | workforce/labor/delegation entries | workerSkillFactor and reserveHoursForState; qualified worker binding on work order | runScheduler capacity/carry-over | operatorId on work order; standing duties | standingDutyAlerts | payroll seam separate from cut | engine/workforce.ts:1114; engine/labor-system.ts; tools/registry-work-order-zones.ts | source-verified |

## Complete trace

Florist sale runs through `sell_direct` with catalog channel terms; unit, grade, capacity, standing and identity gates are state-derived, caller prices/grades are echoed as ignored, and cash is posted once through `sellSpotLot`. The recurring `florist_recurring` specialty programme adds bunch-denominated standing contracts and priced shortfalls. Discovery: catalog-backed reads expose both flower ids and seed SKUs; the agent can identify a bloom crop, a `bunch` unit and a florist channel before spending cash. Enabling: `order_input` fills seed inventory and `plant_field` books a plant work order through the normal work-order planner. Execution: the scheduler completes the order and `applyCropWorkOrderCompletion` creates a stand carrying a `FlowerCuttingState`. Bloom: `advanceCropStandTick` holds the stand at `flowering` inside catalog cut windows. Cut: `harvest_field` gates booking and completion with the same `flowerStandHarvestReady` helper, mints a `bunch` lot with an ornamental handling class and a state-derived grade, and either resets the stand for another cut or clears it on the final cut. Grading and holding: `process_harvest_lot` and `hold_flowers` preserve the grade and add cold-chain state without a dedicated cooler prerequisite. Sale: `sell_direct` enforces unit, grade, capacity and standing gates, ignores caller prices, and consumes the lot once into cash. Durability: ledger/NAV/invariants consume persisted state; the annual cut allowance renews at the day-365 Night boundary. Repeatability across a second cycle and a full 365-day season is **not runtime-probed**.
