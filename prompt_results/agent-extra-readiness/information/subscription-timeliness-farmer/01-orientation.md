# Stage 1 — Orientation

Observation surfaces available subscriptions and the enabling `subscribe` tool. **Works.** [source-verified]

- `get_subscriptions` publishes `activeSubscriptions`, `SUBSCRIPTION_CATALOG` and the current noise multiplier (`src/farmbench/tools/registry/info-economy.ts:502-524`); `subscribe` is in `infoEconomyToolEntries` registered at `src/farmbench/tools/registry.ts:136`.
- `get_observation` surfaces info views including subscriptions; `get_advice` publishes `coveredBySubscription` per source (`src/farmbench/tools/registry/info-advice.ts:313-329`).
- Design intent: `lat.md/information-programs.md#Sensors and subscriptions`. [committed-artifact]
