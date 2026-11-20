# 05 — Livestock: acquiring, tending, and selling animals

Intent: `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/livestock-systems.md#Routine procedures`, `lat.md/tool-plumbing.md#Livestock tools`.

## What exists

The animal surface is broad and mostly optional seams. Core operations:

- `get_herd_status` publishes care ages, neglect flags and reasons from the care ledger (`src/farmbench/engine/care.ts#careStatus`; `lat.md/livestock.md#Herds`). It is historically filed as a "placeholder" in `src/farmbench/tools/registry/foundation.ts:60-68` but is fully wired through `WIRED_E2_TOOL_NAMES` (`:423-453`) and provider-visible.
- `manage_livestock` dispatches `feed`, `collect`, `water`, `sell` (`src/farmbench/tools/livestock/registry-livestock.ts:1196-1203`) and `breed` (`registry-livestock-husbandry.ts:1261`), with cull/euthanize/rehome/track_condition and routine procedures in `src/farmbench/tools/registry/animal-care.ts:180-949`.
- `buy_livestock` creates a herd from zero (`src/farmbench/tools/livestock/registry-livestock-sales.ts:564-726`); `manage_bees establish` creates colonies (`registry-livestock-bees.ts:69-143`).
- `sell_product` sells animal products and is **livestock-only** — catalog products with `category !== 'livestock'` are rejected (`src/farmbench/tools/livestock/registry-livestock-sales.ts:93-98`; `src/farmbench/tools/registry/markets.ts:794-800`). The reference driver uses it for eggs (`src/farmbench/runner/scripted.ts:568-571`).
- Deep health/genetics/welfare/nutrition/disease modules exist and settle through the same ledger (`lat.md/livestock-systems.md`); many are opt-in seams (`lat.md/state-seams.md#Herds, community, and compliance`).

## Works

- Day 1 already has 60 layers, so an agent can collect and sell eggs immediately (`scenario.ts:113-126`). The scripted driver includes daily layer feed/water/egg chores and egg sales (`runner/scripted.ts:322-423,568-571`).
- Care, health, and withdrawal gates are enforced, not decorative: `checkLivestockSaleAllowed` and `withdrawalTicksRemaining` gate sale after treatment (`src/farmbench/engine/livestock-health.ts`), `herdWithdrawalActive` gates food-safety (`src/farmbench/engine/food-safety.ts#herdWithdrawalActive`), and `get_safety_status`/`get_herd_health_status` expose the relevant state (`lat.md/environmental-systems.md#Worker safety`, `lat.md/livestock-systems.md#Preventive herd health`).
- Housing capacity, grazing rest, and overstocking penalties are real (`src/farmbench/engine/housing.ts#checkHousingCapacity`, `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED`, `lat.md/community-welfare.md#Housing and pasture`).

## Broken / missing for an AI agent

1. **A major part of the animal economy is invisible by default.** Genetics, disease detail, preventive-health programmes, poultry cycles, predation, herd-work days, apiary depth, dairy components, and value-added processing are optional seams; the canonical `standard` opening has none of them (`lat.md/state-model.md#Core and extensions`, `lat.md/state-seams.md`). An agent cannot discover what is available purely from the opening observation without reading the tool list.
2. **No single "what does this herd need today?" action.** Care ledgers, disease state, nutrition reserves, water freezing, parasite loads, welfare, and housing are exposed across `get_herd_status`, `get_safety_status`, `get_herd_health_status`, `get_species_status`, `get_predation_status`, etc. There is no consolidated daily-herd briefing in `buildObservation` equivalent to the crop work-order list (`src/farmbench/engine/observe.ts#buildObservation`).
3. **Infrastructure prerequisites are opaque until rejection.** Dairy collection needs a `milking_parlor` or serviced robot (`src/farmbench/tools/livestock/registry-livestock.ts:412-425`); watering needs a `water_system` (`:648-660`); failed wells/pumps refuse irrigation and failed fences refuse pasture assignment (`lat.md/land-water.md#Farm utilities`). The starting farm has the basic structures, but the rejection reasons are not pre-listed in any briefing.
4. **Housing caps create a hard acquisition ceiling** (`src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`, `buy_livestock` cap check at `registry-livestock-sales.ts:605-615`). Buying animals without checking housing wastes cash.
5. **Sales are split across tool families.** Crops use `sell_spot`/`settle_elevator`/`sell_direct`; animal products use `sell_product`. An agent that calls `sell_product` on a grain lot gets a rejection rather than a redirect (`registry-livestock-sales.ts:93-98`).
6. **Provider schemas under-specified most animal-detail tools (fixed in this pass for the highest-impact ones).** Map entries were added for `get_herd_status`, `give_colostrum`, `get_herd_health_status`, `schedule_health_programme`, and `run_herd_diagnostic`. Still action-only: `get_livestock_movements`, `get_apiary_quality`, `register_species_detail`, `perform_species_chore`, `get_species_status`, `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`. Core animal tools (`manage_livestock`, `buy_livestock`, `sell_product`, `manage_bees`) already had broad key sets.

## How to fix

- Add a consolidated `get_herd_daily_briefing` read tool (or extend `buildObservation`) that lists, per herd: head count, due care tasks, feed/water cover days, withdrawal status, active disease, housing headroom, and the specific tool/action that resolves each issue.
- Include `requiredStructure`/`requiredMachine` in animal tool descriptions and return `enablingTool` on rejection, mirroring the dispatcher's pattern for labor and livestock domain gates.
- Have `sell_product` detect a non-livestock product and return `REDIRECT: sell_spot` with the matching tool name instead of a generic rejection.
- Finish the `TOOL_ARG_KEYS_BY_NAME` coverage for every livestock tool so native tool calling can pass `herd_id`, `action`, `product`, and detail/cursor arguments.
