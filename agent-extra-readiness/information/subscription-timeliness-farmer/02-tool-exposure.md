# Stage 2 — Tool exposure

## Question

Is the `subscribe` action registered, routed and callable from a fixed-seed `--seed 1` run through the public dispatcher?

## Intended contract (docs)

`lat.md/tools.md#Tool registry` (lines 7–11): `TOOL_REGISTRY` is built once from per-domain entries and `findTool` / `availableToolsForState` / `providerVisibleTools` resolve and filter it. `lat.md/tools.md#Dispatcher sessions` (lines 13–17): `createSession` + `invokeTool` enforce budgets, validation, idempotency and phase gating, and results are `ok`/`code`/`data` envelopes (`lat.md/public-api.md#Tool envelopes` lines 13–17). `lat.md/tool-catalog.md#Info, compliance, and systems` (lines 37–41) assigns info-economy tools to the `info-value` group.

## What works

- The subscribe action is a first-class registry entry: `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` → tool `name: 'subscribe'`, `domain: 'observe'`, `action: 'subscribe'`, `phase: '*'` (lines 391–488). It is assembled once via `src/farmbench/tools/registry.ts#TOOL_REGISTRY:359` (import at line 44). The `--seed 1` probe found 403 registered tools, 403 provider-visible tools, 403 exported schemas and **0 duplicate names**; `subscribe: true`, `get_subscriptions: true`.
- It is genuinely callable: `invokeTool(session, 'subscribe', { subscriptionId: 'agronomy_service' })` returned `code: 'OK'`, posted a real cash payment, and wrote `subscriptions: ['agronomy_service']` plus a `subscriptionRecords` entry into `state.extendedSystems.infoNetwork` (`info-economy.ts:457-477`). Unknown ids return `UNKNOWN_ID` (408–419), repeats return `ALREADY_ACTIVE` (423–435), the cap is 12 (`MAX_SUBSCRIPTIONS:95`, 436–442), insufficient cash returns `INSUFFICIENT_FUNDS` (443–452), and owner hours are checked (453–456).
- Argument reachability holds: the exported provider schema for `subscribe` exposes `subscriptionId` (probe) through `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376-380`, so both native tool-callers and text callers can supply the parameter the handler reads at `info-economy.ts:402-407`.

## What is broken or missing for an AI agent

- **Orientation is the weak link, not registration.** A callable tool that the default observation never mentions (stage 1 / F4) still requires the agent to guess the name `subscribe` from the 403-name list.
- **The provider schema is over-broad.** `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:251`) is merged into every fallback, giving `subscribe` 333 accepted keys of which only `subscriptionId` is meaningful. This does not block the call but dilutes the schema the agent sees, contrary to the "closed schema" intent in `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35). Low severity; no functional failure observed.

## Fix

1. No registry change needed for reachability — `subscribe` is correctly wired.
2. Pair this stage with the F4 fix (surface the enabling tool in the observation/opportunities) so the registered action is also *discoverable*.
3. Optionally narrow `TOOL_ARG_KEYS_BY_NAME['subscribe']` to `['subscriptionId']` plus `COMMON_TOOL_ARG_KEYS` minus unrelated keys, so providers see a schema that matches the handler.

## Evidence citations

`src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries:391-488` (tool `subscribe` 394–396, payment 461–465, state write 466–477); `src/farmbench/tools/registry.ts#TOOL_REGISTRY:359`; `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:241`, `#COMMON_TOOL_ARG_KEYS:251`, `#fallbackArgKeysFor:376-380`; `src/farmbench/runner/dispatcher.ts#createSession`, `#invokeTool`; probe fields `toolExposure`, `schemaFallbacks`, `fidelityAndDelivery.subscribe.code`.
