# Stage 3 — Purchase exposures

**Question:** are `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial` exposed, routed and real cash debits under `--seed 1`?

## What works (including a now-fixed item)

- All four are registered with phase `'*'` in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`; their handlers validate catalog ids and fields then mutate state and debit cash/hours: `buy_sensor` (`:259-314`), `subscribe` (`:407-434`), `scout_field_visit` (`:535-616`), `run_strip_trial` (`:719-874`). Live chain: `TOOL_REGISTRY` → `availableToolsForState` (`registry.ts:714-733`) → dispatcher `invokeTool` → handler. **[source-verified]**
- **Now fixed:** the earlier HIGH finding that `buy_sensor` and `subscribe` could not be invoked through generated schemas is resolved. `input-schema-fallbacks.json#tools.buy_sensor` now lists `sensorId`, `quantity`, `fieldId`/`field_id`; `#tools.subscribe` lists `subscriptionId`, `subscription`, `subscription_id`. **[source-verified]**

## What is broken / missing

- No residual blocker at the schema/registration layer. Callability under `--seed 1` is inferred from the ungated definitions and the registry chain, not a runtime probe. **[source-verified]**

## How to fix

- None at this stage; keep fallback keys aligned with the handlers' `stringArgAny`/`numberArg` reads.
