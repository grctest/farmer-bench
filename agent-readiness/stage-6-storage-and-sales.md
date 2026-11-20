# Stage 6 — Storage, logistics, and sales

**Agent goal:** move harvested lots into safe storage or straight to a buyer, settle the ticket, and convert product into cash.

Intent: `lat.md/crop-operations.md#Hauling and storage`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md#Markets and prices`, `lat.md/tool-catalog.md#Markets and logistics`.

## Sale paths and what actually works

| Path | Tool(s) | Verified / notes |
|---|---|---|
| Spot elevator (crops) | `sell_spot` | Evening-only (`phase: 'E'`; `src/farmbench/tools/registry/markets.ts:76+`). Accepts `crop` + `quantity` (or `qty`, `:111-115`). With no lot: `INVALID_SALE "no inventory lot for corn"` — informative. The scripted driver sells each harvested lot here and handles `ELEVATOR_REJECTED` (`src/farmbench/runner/scripted.ts:542-562`). `sell_spot` now settles a specific graded lot via `sellSpotLot`, so grade/drying stay on one lot (`lat.md/events-markets.md:11`). |
| Elevator ticket (hauled) | `haul_load` + `settle_elevator` | `settle_elevator({quantityBu, priceCentsPerBu})` works as a legacy calculator (verified 10 bu × 460¢ = 4600¢). The lot path uses `lot_id` (`lat.md/marketing-channels.md#Elevator and freight`). `haul_load` requires a same-day `schedule_delivery` booking covering the bushels; my bare call returned `UNKNOWN_FIELD` — the agent must book first. |
| Direct / CSA / food hub | `sell_direct` | Standing-scaled premium, daily volume limits, packing labour, certification gates (`lat.md/marketing-channels.md#Direct channels`). Wired; not exercised by the reference driver. |
| Livestock products | `sell_product` | Works for eggs/milk/honey; crop products are rejected with `redirect: ['sell_spot','settle_elevator']` (`lat.md/tool-catalog.md:29`). |
| Livestock animals | `manage_livestock sell`, `send_to_processing` | Real movement/withdrawal/disease gates (`lat.md/livestock-systems.md#Movement, processing, and reportables`). |
| Specialty / forward / contracts | `settle_specialty_contract`, `sign_marketing_contract`, `price_hta` | Wired but not needed for a baseline profitable year. |

## Storage reality

- Opening state includes a 1000-bushel `grain_bin_hopper` structure (`src/farmbench/engine/scenario.ts#STRUCTURES`; verified). Grain storage exists from day 1 — no build step required.
- `store_grain` requires **`lotId` + `structureId`** (e.g. `grain_bin_hopper`), not `product`/`quantity`; a wrong call returns `VALIDATION_ERROR "inventory lot and storage structure must exist"` (verified; `src/farmbench/tools/registry/storage.ts:819-843`). The cheat sheet does not list these arguments. **Fix:** add `store_grain: ['lotId','structureId']` to `CORE_TOOL_ARGUMENTS` (`src/farmbench/providers/prompt.ts:93-123`).
- There is no grain-bin *building* tool (only `build_root_storage` for cwt/tons structures, verified to reject a `grain_bin` kind). Not a blocker because the bin is pre-installed.
- Drying/spoilage, bin prep, moisture dockage and mycotoxin risk are real (`lat.md/crop-operations.md#Hauling and storage`; `src/farmbench/engine/drying.ts`, `storage-logistics.ts`). `manage_storage` handles `prep_bin`, `enter_bin`, `dry`, `dry_batch`, `move`, `estimate`.

## What is broken or missing for an agent

1. **The sale step is where the uncalibrated economics bite (F2).** One lot's value is `base_price × quality.valueFactor × (1−stoneDockage) × contractFactor × maltingFactor × diseaseFactor × forageFactor × frostFactor × workerSkillFactor` (`src/farmbench/engine/crop-completion.ts:888-911`). With quality/yield factors provisional (`README.md:7`), the agent cannot learn a reliable "plant X, sell Y" rule from the simulator. **Fix:** calibrate before publishing profit claims.

2. **Evening-only `sell_spot` is a hidden scheduling constraint.** The prompt states "Evening-only tools: sell_spot, schedule_maintenance" (`src/farmbench/providers/prompt.ts:90`), so this one is covered — but an agent using a native tool schema sees `phase: 'E'` while a text-only agent relies on that one line.

3. **`haul_load` booking dependency is not in the cheat sheet.** The description mentions `schedule_delivery`, but a model may call `haul_load` first and burn a round on `UNKNOWN_FIELD`. **Fix:** include the two-step sequence in the prompt.

4. **No crop products via `sell_product`.** The redirect code is helpful (`lat.md/tool-catalog.md:29`), but the cheat sheet's `sell_spot: ['crop','qty']` is the only crop-sale hint. Fine once the agent reads the rejection.

## Scoring context

`scoreFarmRun` always returns both holding and forced-liquidation NAV; bankruptcy forces the liquidation basis (`lat.md/scoring.md#NAV and outcomes`). The opening NAV of `$346,560` is the hurdle. Profitability, not just NAV, is the agent's goal — see [stage 7](stage-7-agent-loop-and-profit.md).

**Next:** [stage 7 — the agent loop and profitability](stage-7-agent-loop-and-profit.md).
