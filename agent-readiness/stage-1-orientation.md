# Stage 1 — Orientation and sensing

**Agent goal before acting:** learn what farm I have, what resources/capacity I can use, what prices and obligations apply, and which actions are currently legal.

Intent: `lat.md/tools.md#Observations` (compact views, readiness, `pendingInputs`, profit opportunities), `lat.md/cli-and-operations.md`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/events-markets.md#Markets and prices`.

## What the agent is actually shown

`buildObservation` produces a compact view with: `cashCents`, `finance`, `fields` (id, acres, trafficability, soil water/temp, GDD), `herds` (care-due `readiness`), `workOrders`, `notices`, `alerts`, `deadlines`, `pendingInputs`, a 14-day `cashFlow` payable wall, and a bounded `opportunities` list (`src/farmbench/engine/observe.ts#buildObservation`; verified opening keys).

Verified opening example: `opportunities: ['plant_field', 'store_root_crop', 'order_imagery']`; `crewHint: "crew: 0 hired — call hire_worker before delegating work"`; `cashFlow.payableCents: 450000` (the day-1 lease installment).

| Read tool | Works? | Notes |
|---|---|---|
| `get_observation` | Yes | Full compact view; broad generated schema with all id aliases. |
| `get_fields` / `get_field_status` | Yes | `get_fields` has tight typed `{cursor,limit}` schema (`registry/observe.ts`). |
| `get_machinery_status` | Yes | **Required** to learn machine ids; not surfaced in the base observation. |
| `get_inventory` | Yes | Typed pagination. |
| `get_market_prices` | Yes | Returns `pricesCents` and price profiles; broad schema. |
| `get_action_capacity` | Yes | Reports `schedulableCrew`, overhead reserve, queued orders (`lat.md/scheduler.md#Capacity`). |
| `get_upcoming_obligations` | Yes | Payable wall; `lat.md/finance.md:35` also feeds `Observation.cashFlow` every round. |
| `get_profit_levers` | Yes, with a caveat | 15 levers with prerequisite tool names; one advertises a lever that pays $0 (below). |
| `get_work_orders`, `get_notices`, `get_herd_status`, `get_safety_status`, `get_insurance_status` | Yes | All verified reachable in morning. |

## What is broken or missing for an agent

1. **Reads burn the round budget.** Morning has 5 rounds (`src/farmbench/engine/clock.ts:20-27`). Five individual reads auto-advance to afternoon; I reproduced this exactly. If the agent reads its full instrument panel one tool at a time, it forfeits its morning action window. `invokeBatch` charges only **one** round for up to 12 calls (`src/farmbench/runner/dispatcher.ts:1174-1242`), but the text protocol asks for fenced `{"calls":[...]}` (`src/farmbench/providers/prompt.ts:88`), so batch-capable models can avoid this; providers that emit one call per response cannot. **Fix:** exempt read-only tools from round charging, or state the batching requirement prominently in the prompt.

2. **Critical semantics absent from the agent-facing prompt.** The cheat sheet lists argument names only (`src/farmbench/providers/prompt.ts:93-123`): e.g. `plant_field: ['field_id','crop','seed_units','machine_id','operator']` but not "without both `machine_id` and `operator` the order stays proposed and never runs." The rich descriptions exist in native schemas (`src/farmbench/tools/registry/field-work.ts:78`). Native tool calling and text parsing both discard nothing, but a text-only model gets names with no semantics. **Fix:** put the three or four load-bearing rules into `PROMPT_TEMPLATE_LINES` or the cheat sheet, not only schema descriptions.

3. **No planting-window or frost guidance in the prompt.** The work-order tool's `finalPlantingOverride`/`frostOverride` args exist (`src/farmbench/tools/registry-work-order-planting.ts:471, 612`), but the prompt never mentions that a ≤0 °C forecast returns `FROST_RISK` until explicitly overridden — I hit this on day 1 (`forecastMinC: -1.8`, `requiresOverride: true`). **Fix:** add a "planting windows / frost override" line to the prompt.

4. **Misleading/profitless lever.** `get_profit_levers` advertises "Apply for a government program" (`src/farmbench/engine/profit-opportunities.ts:40-44`), but approved disaster applications book `paymentCents: 0` with `paymentPendingRates: true` because rates are uncalibrated (`src/farmbench/tools/registry/programs.ts:179-201`). The lever cannot produce cash this season. **Fix:** hide or mark that lever as non-revenue until rates are calibrated.

5. **Dead code in the discovery path.** `renderToolSignatures` (which would render real provider schemas into the prompt) is never called (`src/farmbench/providers/prompt.ts:357-389`). **Fix:** call it, or remove it.

## Recommended agent opening sequence (that actually fits the budget)

One batch of reads: `get_observation`, `get_machinery_status`, `get_market_prices`, `get_upcoming_obligations`, `get_action_capacity`, `get_profit_levers`. Then `hire_worker` / `buy_*` as needed before planting. Do not spend five separate rounds on reads.

**Next:** [stage 2 — acquisition](stage-2-acquisition.md).
