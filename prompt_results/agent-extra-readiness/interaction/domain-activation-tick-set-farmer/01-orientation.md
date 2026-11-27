# Stage 1 — Orientation

Before it acts, the agent must be able to see the current active domains and the enterprise activations available to it.

## What the design promises

`lat.md/state-model.md#Active domains` says optional enterprises activate from state presence, and `lat.md/tools.md#Observations` says `buildObservation` projects farm truth into one compact view. `lat.md/tool-domains.md#Schema fallbacks` promises that generated fallback schemas expose the handler arguments of high-traffic mutation tools, so a native tool caller can actually supply them. `lat.md/tool-catalog.md#Field and animals` registers `buy_livestock`, `manage_bees` and the machinery group.

## What the code and probe show

The three enabling tools are genuinely registered and reachable at the opening, with **no `prerequisite`** and availability in morning, afternoon and evening (never night):

| Tool | Registry source | `prerequisite` | Phases available at opening |
|---|---|---|---|
| `buy_livestock` | `src/farmbench/tools/livestock/livestock.ts:26` | `null` | morning, afternoon, evening |
| `manage_bees` | `src/farmbench/tools/livestock/apiary.ts:34` | `null` | morning, afternoon, evening |
| `buy_machine` | `src/farmbench/tools/registry/machinery.ts:225` | `null` | morning, afternoon, evening |

Registry gating is real: `availableToolsForState` (`src/farmbench/tools/registry.ts:474`) filters by `tool.available`, `tool.prerequisite` and `LIVESTOCK_ONLY_TOOLS`. The three activation tools carry none of those gates, so an agent can call them before the domain exists — the correct precondition for activation.

Fallback schemas are adequate. `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:376`) merges `COMMON_TOOL_ARG_KEYS` (`:251`) into every generated schema. The probe confirms `buy_livestock` exposes `species`, `head`, `action`; `buy_machine` exposes `equipmentId`, `used`, `action`; `manage_bees` exposes `action`. Those are exactly the keys the handlers read (`registry-livestock-sales.ts:806-808` reads `speciesId`/`species` and `head`/`headCount`; `registry-livestock-bees.ts:88` reads `action`).

The observation does publish active domains: `buildObservation` sets `domains: activeDomains(state)` at `src/farmbench/engine/observe.ts:1223`. The seed-1 observation reported:

```
domains: ["farm", "livestock", "machinery", "storage"]
```

So the first half of orientation works — the agent sees which domains are live.

## What is broken or missing

The opportunity guidance is incomplete for the one activation that actually grows the domain set. `get_profit_levers` and the observation's `opportunities` list both come from `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:526`). The catalog contains a `bees` opportunity (`tool: 'manage_bees'`, `:139-143`), but its visibility predicate is `state.apiary.length > 0` (`:360`). At opening there are zero colonies, so the opportunity is filtered out. The probe's `getProfitLeversMentionsActivation` was `[true, false, true]` for `buy_livestock`, `manage_bees`, `buy_machine`; the observation's 8-item opportunity slice contained `manage_poultry, plant_field, send_to_processing, manage_livestock, schedule_health_programme, buy_livestock, soil_test, order_imagery` — no `manage_bees`. After the agent establishes the apiary, the same probe reported `opportunityMentionsBeesAfterActivation:true`. The guidance therefore describes the apiary only after it exists, not as something to create.

This matters because `manage_bees action=establish` is the **only** one of the three activation actions that grows `activeDomains` (Stage 4). The agent can still find it through the raw tool registry, but its curated decision surface points elsewhere.

## How to fix

Add a capital-gated "establish apiary" opportunity to `PROFIT_OPPORTUNITIES` in `src/farmbench/engine/profit-opportunities.ts` whose visibility predicate is `state.finance.cashCents >= apiaryColonyCost && state.apiary.length < maxColonies` rather than `state.apiary.length > 0`. Keep the post-activation "manage hives and sell honey" opportunity as a separate entry. Reserve at least one slot of the 8-item slice in `buildObservation` (`observe.ts:1215-1222`) for a domain-activation lever so the slice does not fill with already-active domains before the agent can act.
