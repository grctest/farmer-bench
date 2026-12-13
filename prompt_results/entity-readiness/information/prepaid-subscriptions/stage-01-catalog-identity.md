# Stage 1 — Catalog identity

Each of the four feeds has an id, price, term and covered-source list in the catalog, and a caller
cannot declare a feed id or coverage. Per-feed coverage was checked separately.

## Evidence matrix

| Feed | Catalog row (`src/farmbench/engine/info-subscriptions.ts:32-85`) | Price | Term | Covered sources | Kind / band / lag | Evidence |
|---|---|---|---|---|---|---|
| `market_news` | `33-45` | 24,000¢ | 365 d | `market_analyst` | market / 0.65 / 1 d | source-verified |
| `weather_premium` | `46-58` | 18,000¢ | 365 d | `paid_weather_service` | weather / 0.6 / 0 d | source-verified |
| `agronomy_service` | `59-71` | 42,000¢ | 365 d | `crop_consultant` | agronomy / 0.65 / 1 d | source-verified |
| `advisory_desk` | `72-84` | 60,000¢ | 365 d | `farm_lender`, `equipment_dealer` | advisory / 0.55 / 0 d | source-verified |

| Item | Exact source symbol | Evidence |
|---|---|---|
| Lookup authority | `SUBSCRIPTION_BY_ID`/`subscriptionDefinition` `info-subscriptions.ts:87-100`; unknown id throws `RangeError` | source-verified |
| Handler id resolution | `subscribe` resolves the id and returns `UNKNOWN_ID` with the published id list (`src/farmbench/tools/registry/info-economy.ts:459-479`) | source-verified |
| Coverage cannot be declared | the handler reads only `subscriptionId`/aliases (`info-economy.ts:461-467`); `coveredSourceIds` is not a validation key, so a closed schema rejects it (`registry.ts:242-261`, `input-schema-fallbacks.ts` `ALL_TOOL_ARG_KEYS`) | source-verified |
| Aliases | `TOOL_ARG_ALIASES` maps `subscription`/`subscription_id` → `subscriptionId` (`tools/registry-types.ts`) | source-verified |
| Covered ids exist | all five covered ids are rows of `PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:54-137`) | source-verified |
| Single registry entry | `subscribe` `info-economy.ts:453`, `get_subscriptions` `553`; duplicate names throw (`registry.ts:851-858`) | source-verified |
| Provider visibility / availability | no `placeholder`, `available` or `prerequisite`; `providerVisibleTools` and `availableToolsForState` admit them (`registry.ts:955-979`, `986-988`) | source-verified |
| Public catalogue | `get_subscriptions` returns `SUBSCRIPTION_CATALOG` (`info-economy.ts:565-587`); the observe info slice publishes `availableSubscriptions` with `enablingTool: 'subscribe'` (`src/farmbench/engine/observe.ts:3463-3470`) | source-verified |

## Trace

- Public action: `subscribe {subscriptionId}`; `get_subscriptions {}`.
- Registration: `info-economy.ts:450-591`.
- Dispatcher: `invokeTool` → `invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs`
  (`runner/dispatcher.ts:924-947`, `1008`, `1284-1305`).
- Handler: `info-economy.ts:458-548`.
- Engine mutation / Night / persisted state: none at lookup (stage 2).
- Observation: catalogue + active records + per-source multipliers.
- Ledger/NAV: on purchase (stage 2).
- Evidence: source-verified.

## Findings

- **PS-04 (Low):** `MAX_SUBSCRIPTIONS = 12` (`info-economy.ts:112`, checked at `499-505`) is dead:
  only four catalog feeds exist and `assertSubscriptions` rejects more than
  `SUBSCRIPTION_CATALOG.length` records (`state/invariants-community.ts:288`). The two caps disagree
  and the handler cap can never bind.

## Verdict

**Fully functional.** All four feeds are catalog-owned; a caller-declared id is validated and a
caller-declared coverage has no schema path.
