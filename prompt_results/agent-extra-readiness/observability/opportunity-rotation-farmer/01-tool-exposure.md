# 01 — Tool exposure

**Question:** is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?

**Outcome:** **Yes for the two observation tools on the registered surface; partial for the text prompt.** `get_observation` and `get_profit_levers` are both registered, provider-visible, routed through the dispatcher, and callable in the seed-1 probe. However, `get_profit_levers` is not prioritized into the 200-name text-prompt slice, and the default 12k-char prompt build trims the `opportunities` section away.

## Contract (documented)

- `lat.md/tools.md#Observations` — observation is the bounded agent view; `buildObservation` projects an `opportunities` list of up to eight entries, and `get_profit_levers` publishes the full validated lever list.
- `lat.md/tools.md#Tool registry` — tools are the sole mutation path; `TOOL_REGISTRY` is the immutable superset, `availableToolsForState` narrows by phase/state, and `invokeTool` admits a call.
- `lat.md/state-model.md#Active domains` — domains are reported in the observation.

## Source trace (with live callers)

1. **Registration**
   - `get_observation`: `src/farmbench/tools/registry/observe.ts:328` (`name: 'get_observation'`, `phase: '*'`), included through `observeToolEntries` in `src/farmbench/tools/registry.ts`.
   - `get_profit_levers`: `src/farmbench/tools/registry/profit-levers.ts:21` (`phase: '*'`, `readOnly: true`), assembled at `src/farmbench/tools/registry.ts:211`.
2. **Visibility**
   - `src/farmbench/tools/registry.ts:1000` (`isAgentAdmitted`) and `:1006` (`providerVisibleTools`) admit both; probe reports 533 provider-visible tools.
   - `get_observation` is in `INFORMATION_DOMAIN_TOOL_NAMES` (`src/farmbench/tools/registry.ts:222`), so it is prioritized into the text-prompt tool slice.
   - `get_profit_levers` is **not** in `INFORMATION_DOMAIN_TOOL_NAMES`; it falls into the tail of `visibleToolNames` (`src/farmbench/providers/prompt.ts:335-384`, capped at 200 names by `:223`).
3. **Call routing**
   - `src/farmbench/runner/dispatcher.ts:416` (`createSession`) → `:961` (`invokeTool`) → `:1124` (`invokeToolCore`).
4. **Observation build**
   - `get_observation` handler calls `buildObservation(state, …)` (`src/farmbench/tools/registry/observe.ts:350`).
   - `buildObservation` calls `buildObservationContext` (`src/farmbench/engine/observe-views.ts:6968`), which builds `visibleOpportunities = visibleValidatedProfitOpportunities(state)` (`observe-views.ts:7968`), then `selectObservedOpportunities(...)` at `src/farmbench/engine/observe.ts:5999`.
   - `get_profit_levers` calls `visibleValidatedProfitOpportunities(state)` directly (`profit-levers.ts:42`) and `fullOpportunityReport(state)` (`profit-levers.ts:45`).

## Observed evidence (`seed 1`)

- `invokeTool(session, 'get_observation', {})` → `OK`, 8 opportunities.
- `invokeTool(session, 'get_profit_levers', {})` → `OK`, `levers: 42`, `opportunityReport: 63`.
- `providerVisibleTools()` → 533 tools; both tools present.
- `buildDayPrompt(session, 1)` → `window.trimmedSections` includes `"opportunities"`; the prompt text does not contain `get_profit_levers`, and the opportunities section is emptied by the trim step.

## Findings

- **What works:** both tools are registered, phase-unrestricted, provider-visible, dispatcher-routed, and callable on a fixed-seed run. A model with all 533 native tool schemas can call `get_profit_levers`.
- **Missing / broken:** for a text-only provider the default prompt (12,000-char budget) elides `opportunities` and omits `get_profit_levers` from the 200-name list. The agent then has no text-visible path to the full lever list, and the observation's 8-lever slice is not shown at all.
- **Evidence class:** `runtime-probed (seed 1)`, `source-verified`.

## Fix pointers

- **F-02** in [findings-and-fixes.md](findings-and-fixes.md): add `get_profit_levers` to `INFORMATION_DOMAIN_TOOL_NAMES`; stop trimming `opportunities` to `[]` before the tool list, and preserve a compact opportunity digest (or a pointer to `get_profit_levers`) when the budget is tight.

