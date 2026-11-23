# Stage 1 — Orientation

## Question

Does `buildObservation` and the info reads surface available subscriptions and their enabling `subscribe` tool, so an agent knows a paid fidelity/timeliness upgrade exists before it acts?

## Intended contract (docs)

`lat.md/information-programs.md#Sensors and subscriptions` (lines 13–17) publishes a concrete contract: `SUBSCRIPTION_CATALOG`, `subscriptionDefinition`, `createActiveSubscription`, `advisedLagDays` and `advisedVisitCostCents` exist to price information services, and `adviceSubscriptionMultiplier` / `scoutingSubscriptionMultiplier` reduce uncertainty. `lat.md/tools.md#Observations` (lines 19–25) says a compact observation exposes opportunities naming their enabling tool so a text-only agent can act. `lat.md/precision-agronomy.md#Scouting` (lines 7–11) prices scouting visits whose findings subscriptions can sharpen.

## What works

- Six info tools are registered and reachable: `subscribe`, `get_subscriptions`, `get_info_network`, `get_advice`, `scout_field_visit`, `get_scouting_history` (probe: all `true`). `get_info_network` (`src/farmbench/tools/registry/observe.ts#get_info_network:1200-1215`) calls `informationNetworkSnapshot`, which publishes `catalogue.subscriptions` with every offer's id, cost, noise/lag fields and covered sources (`src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:126-165`, `#catalogue:116-124`).
- `get_subscriptions` (`info-economy.ts:489-518`) explicitly returns active subscriptions, the full catalog, and the current aggregate `noiseMultiplier`. An agent that knows the tool name can discover the purchase.
- `lat.md/tool-domains.md#Schema fallbacks` is live: `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:241` / `#COMMON_TOOL_ARG_KEYS:251` are merged by `#fallbackArgKeysFor:376-380`; the exported provider schema for `subscribe` contains `subscriptionId`, and `get_advice` contains `source` and `topic` (probe), so a native tool-caller can actually send the enabling arguments.

## What is broken or missing for an AI agent

- **The primary observation is silent on subscriptions.** `src/farmbench/engine/observe.ts#buildObservation:667` produces 30 keys with no `info`/`subscription` field; the `--seed 1` probe reports `observationMentionsSubscription: false` and `observationMentionsSubscribeTool: false`. The `get_observation` tool (`observe.ts:251`) is the agent's default read, so a fresh agent sees no hint that paid fidelity exists.
- **The opportunity list never advertises the purchase.** The 8 published `opportunities` are poultry/crop/processing/herd/health/bootstrap-herd/soil-test/precision — none names `subscribe`, `get_advice`, or `scout_field_visit`. `lat.md/tools.md#Observations`' promise that opportunities carry `tool` + `requires` is not used for the info economy.
- **Discovery depends on guessing tool names.** There is no `get_info_network` or `subscribe` entry in the observation/opportunity surface; only the flat 403-name tool catalog distinguishes them. (Finding F4.)

## Fix

1. Add a compact `info` view to `src/farmbench/engine/observe.ts#buildObservation:667` carrying active subscription ids, their `noiseMultiplier` / `lagReductionDays` / `coveredSourceIds`, and `availableSubscriptions` from `SUBSCRIPTION_CATALOG`.
2. Add an opportunity entry `{ id: 'information', tool: 'subscribe', label: 'Buy a fidelity/timeliness subscription', requires: 'cash and setup owner hours' }` via `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` so the enabling tool is named in the default read, matching `lat.md/tools.md#Observations`.
3. Keep `get_info_network` and `get_subscriptions` as the detailed follow-up reads; link them from the new `info` view.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/tools/registry/observe.ts#get_observation:251`, `#get_info_network:1200-1215`; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:126-165`, `#catalogue:116-124`, `#get_subscriptions:489-518`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY:359`; `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:241`, `#fallbackArgKeysFor:376-380`; probe fields `orientation.observationMentionsSubscription`, `orientation.opportunities`, `schemaFallbacks`.
