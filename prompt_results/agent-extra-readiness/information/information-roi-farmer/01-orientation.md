# Stage 1 — Orientation

Does the status view surface purchasable info tools, costs and enabling actions before spend?

## What works

- `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:68`, phase `'*'`) publishes installed sensors, active subscriptions, scouting precision by field/focus, trial estimates and forecast calibration — the portfolio state an A/B needs. **[source-verified]**
- `get_info_network` (`src/farmbench/tools/registry/observe.ts:1432`, order 60, phase `'*'`) returns `informationNetworkSnapshot(state)` covering the same seams. **[source-verified]**
- Real purchase tools are registered in `infoEconomyToolEntries` (`src/farmbench/tools/registry/info-economy.ts:255`) and spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:136`). **[source-verified]**

## What is broken / missing

- Native discovery is schema-driven. `buy_sensor` needs `sensorId`/`sensor`/`sensor_id` (`info-economy.ts:267`) and `subscribe` needs `subscriptionId`/`subscription`/`subscription_id` (lines 415-420); none of these keys are in `src/farmbench/tools/input-schema-fallbacks.ts` (`COMMON_TOOL_ARG_KEYS:678`, `TOOL_ARG_KEYS_BY_NAME:226`). The closed generated schema (`registry.ts#fallbackInputSchema:263`) hides the very argument needed to spend. **[source-verified]**
- `get_observation` does not carry a tool list; `Available tools:` is a prompt line (`src/farmbench/providers/prompt.ts:447`). **[source-verified]**

## Fix

Register `sensorId`/`subscriptionId` aliases in `input-schema-fallbacks.ts` and include purchase tools' cost bands in `get_value_of_information` so an agent can compare spend before buying.
