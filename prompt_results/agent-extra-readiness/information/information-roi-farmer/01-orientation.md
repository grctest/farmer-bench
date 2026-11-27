# Stage 1 — Orientation

## Question

Before spending anything, does the agent's status view surface purchasable information tools, their costs and their enabling actions, and does it show owned information state (sensors, subscriptions, scouting/trial results)?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `buildObservation` projects fields, work orders, alerts, deadlines, notices and a previous-day result "without leaking internal or operator-only state." `lat.md/tool-catalog.md#Info, compliance, and systems` groups `info-advice`/`info-value` as information sellers and `lat.md/tool-plumbing.md#System tool groups` places `infoEconomyToolEntries` in the observe domain. `lat.md/information-programs.md#Sensors and subscriptions` describes sensors and subscriptions as priced fidelity upgrades. `lat.md/agent-readiness.md` records that `buildObservation` publishes `opportunities` with `tool`/`label`/`requires` so a text-only agent can act.

## What works

- `get_observation` is reachable and rich: the `--seed 1` probe returned `ok: true` with 29 keys (`cashCents`, `fields`, `workOrders`, `opportunities`, `deadlines`, `notices`, `readiness`, `rumours`, …).
- `get_profit_levers` is reachable and returns 37 levers, including `soil_test` and `precision` (`order_imagery`) — so some information-adjacent actions are advertised.
- The four purchase tools are registered in the 403-tool registry (stage 3) and their descriptions name the required ids and the fact that they charge cash.

## What is broken or missing for an AI agent

- **No purchase affordance in the status view.** The 29 observation keys contain no `sensors`, `subscriptions`, `scouting`, `stripTrials`, `information`, or `infoCatalog` key. `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) never projects the info-network seam even though `informationNetworkSnapshot` (`src/farmbench/tools/registry/info-economy.ts:127`) assembles exactly that view.
- **No information lever.** The 37 `get_profit_levers` ids contain none of `buy_sensor`, `subscribe`, `scout_field_visit`, or `run_strip_trial`. The catalogue of visibleProfitOpportunities therefore cannot lead an agent to an information purchase.
- **Costs are behind extra calls.** Prices live in `SENSOR_CATALOG` (`src/farmbench/engine/info-sensors.ts#info-sensors.ts:34`) and `SUBSCRIPTION_CATALOG` (`src/farmbench/engine/info-subscriptions.ts:32`), visible only through `get_sensors`/`get_subscriptions`/`get_value_of_information` — none of which is mentioned by the opening observation.
- **Owned information state is invisible in the status view.** After the paid bundle, the observation was unchanged in shape; owned sensors (1) and active subscriptions (1) were retrievable only via dedicated reads. This means the A/B cannot be run from the status view alone.

## Fix

1. Add an `information` view to `buildObservation` carrying `activeSensors`, `activeSubscriptions`, scouting summary, strip-trial status, and the purchase tool names with their costs (reuse `informationNetworkSnapshot` rather than rebuilding the projection).
2. Add four levers to `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (`buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`) with `tool`, `label`, `requires: 'cash and a field'`.
3. Surface the just-purchased state as a one-line notice on the next observation so the agent can confirm the debit and the fidelity gain without an extra tool round.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:127-165`; `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG:34`; `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG:32`; `--seed 1` probe `orientation.observationKeys`, `discover.json#leverIds`.
