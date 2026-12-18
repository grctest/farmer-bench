# Stage 2 — Tool exposure

**Question:** is the `subscribe` action registered, routed and callable from a fixed-seed `--seed 1` run?

## Documented contract

`lat.md/tools.md#Tool registry`: `TOOL_REGISTRY` is the immutable superset; `availableToolsForState` narrows by phase/state; `providerVisibleTools` hides gated placeholders. `lat.md/simulation.md#Phase clock`: `*` tools are callable in all interactive phases; night rejects mutations with `PHASE_NOT_ALLOWED`.

## Traced live chain (static — runtime probe skipped)

- **Registered:** `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` defines a tool with `name: 'subscribe'`, `domain: 'observe'`, `action: 'subscribe'`, `phase: '*'` (lines 466–475). `src/farmbench/tools/registry.ts`#orderedTools spreads `...infoEconomyToolEntries` (line 145), so it is in `TOOL_REGISTRY`.
- **Provider-visible:** the entry has no `placeholder: true` / `agentSafe: false`, so `providerVisibleTools()` (registry.ts ~968) includes it. `registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` also folds in every `infoEconomyToolEntries` name (line 223), so the 200-name prompt slice front-loads it.
- **Schema-advertised:** `src/farmbench/tools/input-schema-fallbacks.json` includes `"subscribe": [..., "subscription", "subscriptionId", "subscription_id", ...]`, so `fallbackArgKeysFor` / `toolArgSchema` can express the call. `src/farmbench/tools/registry/info-economy.ts#subscribe` handler accepts all three aliases via `stringArgAny(input, 'subscriptionId', 'subscription', 'subscription_id')` (lines 490–495).
- **Routed:** `src/farmbench/runner/dispatcher.ts#invokeTool` resolves names through `findTool` and admits closed-schema args via `validateToolArgs`; the handler is the live `invoke` (no `NOT_IMPLEMENTED` branch). `TOOL_BY_NAME` throws on duplicate names at module load, so there is exactly one `subscribe`.
- **Fixed seed:** the handler reads `context.seed` only for downstream reads; subscription creation itself is deterministic from `infoDate(state.clock...)`. Per operator instruction, a `--seed 1` dispatcher probe was **not** run; the static registration/route/schema chain above is the evidence.

## What works

`subscribe` is registered once, provider-visible, schema-advertised with the right argument aliases, phase-`*`, and dispatched to a live handler that mutates state.

## What is broken / missing

None at the exposure layer. The handler's guards are correctly fail-closed: unknown id → `UNKNOWN_ID` with the catalog list (lines 499–507); duplicate active → `ALREADY_ACTIVE` (515–527); cap → `LIMIT_REACHED`; insufficient cash → `INSUFFICIENT_FUNDS` with `borrow_operating_line` (535–545); caller-supplied `noiseMultiplier` is rejected as `VALIDATION_ERROR` (477–489); a forged record would fail `src/farmbench/engine/state/invariants-community.ts#assertSubscriptions` (lines 300–341), which re-checks every record field against `SUBSCRIPTION_CATALOG`.

## How to fix

No fix required. (Note for completeness: `lat.md/tool-catalog.md#Information, advice, and read-only diagnostics` names `info-advice` and `info-value` but not `info-economy` where `subscribe` lives; add a one-line catalog reference for discoverability — documentation-only.)
