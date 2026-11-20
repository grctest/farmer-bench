# Stage 2 — Acquisition (seeds, inputs, equipment, land, labor)

**Agent goal:** turn starting cash into the resources needed to farm — seed/fertilizer/feed, machines, land, and people.

Intent: `lat.md/machinery-labor.md` (inputs, upkeep, acquisition, hiring), `lat.md/land-water.md` (parcels/leases), `lat.md/finance.md` (credit), `lat.md/tool-catalog.md#Money and risk`.

## What works (verified)

| Action | Tool | Result |
|---|---|---|
| Order seed/feed/fertilizer | `order_input` | Creates a catalog-priced order with `dueDay`/`etaTick`; morning delivery tick adds the inventory lot and removes the scheduled item (`src/farmbench/tools/registry/inputs.ts:27-292`; `src/farmbench/engine/input-market.ts:704-806, 845-932`). No "ordered but never arrives" gap. |
| Buy equipment | `buy_machine` | Verified: `{equipmentId:'utility_tractor_75', used:true}` created `M-11`, charged 1,470,000¢, delivered immediately. Handles lead time, factory options, financing (`src/farmbench/tools/registry/machinery.ts:142+`). |
| Lease / contract / hire-out | `lease_machine`, `hire_contractor`, `borrow_operating_line` | Wired to real engine functions and ledger postings. |
| Buy land / lease | `buy_land`, `create_lease`, `bid_on_land_auction` | Wired (`lat.md/land-water.md#Parcels and ownership`). |
| Hire people | `hire_worker` | Verified: `{role:'operator', skill:1.2, hourlyWageCents:2500}` created `W-1`, `employed: true`, $50 hiring cost. (`src/farmbench/tools/registry/labor.ts:64+`). No availability predicate — intentionally bootstrap-able. |
| Buy livestock | `buy_livestock` | Verified: created `H-002` (10 beef cows) and activated the livestock domain. See [stage 5](stage-5-animals.md). |

**Input delivery timing.** The tool description promises "next-morning delivery" (`src/farmbench/tools/registry/inputs.ts:32`), but lead time is supplier-dependent: 1 day for `next_morning`, 7 for `weekly_slot`, else 3 (`src/farmbench/engine/input-market.ts:508-513`). The result reports the real `dueDay`, so an agent that reads it is safe; one that trusts the description may plant too early. The observation's `pendingInputs` list exists specifically to prevent this (`lat.md/tools.md:21`), which mitigates the mismatch. **Fix:** make the description say "supplier-dependent lead time; see dueDay."

## What is broken or missing for an agent

1. **Starting machines are plentiful; buying is optional.** The agent starts with a full 10-machine fleet, so `buy_machine` is rarely needed in year 1 — the profit lever list does not emphasize this. Not a bug, but the acquisition surface is much larger than a profitable year requires.

2. **Rent and household draw are fixed and large.** `$225/acre` rent on the 40-acre field (`src/farmbench/catalog/data/parcels.json:14`) ≈ `$9,000/yr`, and `$3,000/month` household draw (`src/farmbench/engine/scenario.ts:29`) ≈ `$36,500/yr`. These nightly costs run regardless of agent action and dominate the loss on bad-weather seeds (see [stage 7](stage-7-agent-loop-and-profit.md)). **Fix (calibration, not code):** either lower fixed draw, raise/calibrate crop yield, or give the agent a genuine early revenue lever.

3. **Hiring is only useful for delegation, not for activating field work.** The `plant_field`/`harvest_field` descriptions explicitly say "Hiring crew does not remove the operator requirement" (`src/farmbench/tools/registry/field-work.ts:78`). The owner `W-owner` remains the practical operator for the whole season; hired workers are needed for `assign_task`/`delegate_work_order` and to unlock 8 labor tools (348 → 356 provider tools after one hire, verified). **Fix:** make the distinction explicit in the prompt: hire for chores/delegation, use `W-owner` for machine work.

4. **Schema-fallback gap for acquisition-adjacent mutations.** Several operational mutations still advertise only `action` to native tool callers via `TOOL_ARG_KEYS_BY_NAME[name] ?? ['action']` (`src/farmbench/tools/registry.ts:223-236`). `terminate_intercrop` is a concrete case (reads `fieldId`, advertises only `action`; `src/farmbench/tools/registry/intercropping.ts:73-85`). **Fix:** extend the fallback inventory for these tools.

## Acquisition → work handoff

After acquiring seed, the agent must **wait for the morning delivery tick** before planting. The scripted driver pre-orders seed the prior Evening and checks `pendingInputs`/inventory before planting (`src/farmbench/runner/scripted.ts:482-510, 577-604`). An agent that plants without seed on hand can still take a "provisional path" in some work-order handlers, but this is not a reliable strategy.

**Next:** [stage 3 — work orders and labor](stage-3-work-orders-and-labor.md).
