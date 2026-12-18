# Stage 1 — Tool exposure

**Stage question:** is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run? And is the opportunity surface it feeds actually reachable by the agent?

## Documented contract

`lat.md/tools.md#Observations` says a bounded `opportunities` list (up to eight) is selected from `visibleProfitOpportunities`, and that `get_profit_levers` "publishes the full validated lever list … rather than this truncated observation slice; each observation entry carries `tool`, `label` and `requires` so a text-only agent can act on it." `lat.md/tool-catalog.md#Observation and memory` places `get_observation` at order 0 in the observe group and describes `get_profit_levers` (order 151.5, finance) as a read-only lever list. `lat.md/tools.md#Tool registry` says the registry is the immutable superset, `availableToolsForState` narrows by phase/state, and `invokeTool` admits a specific call.

## What works

1. **Observation tool is registered and routed.**
   - `src/farmbench/tools/registry/observe.ts#observeToolEntries` (lines 312–362) declares `get_observation` with `domain: 'observe'`, `phase: '*'`, no `available`/`prerequisite` gate, and a handler that calls `buildObservation(state, …)`.
   - It is spread into the single catalog at `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and resolved by `#findTool` (line 1002).
   - `src/farmbench/runner/dispatcher.ts#invokeToolCore` (line 1084) resolves the tool at line 1146, checks phase at lines 1178–1191 and prerequisite at 1264–1283, so a fixed-seed session can call it in every interactive phase.
2. **Profit-lever discovery tool is registered.**
   - `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` registers `get_profit_levers` at order 151.5, `domain: 'finance'`, `phase: '*'`, `readOnly: true`; it is spread into `TOOL_REGISTRY` at `registry.ts` line 210.
   - Its handler calls `visibleValidatedProfitOpportunities(state)` for `levers` and `fullOpportunityReport(state)` for the 63-row report.
3. **Enabling-tool references are installed at registry construction.**
   - `registry.ts` line 973 calls `installRegisteredToolNames(providerVisibleTools())`, so `validateRegisteredToolReference` inside `visibleProfitOpportunities` has a live name set in provider runs.

## What is broken or missing

### ORF-11 (Medium) — the full-list discovery tool is not protected by the text-prompt tool-name slice

The text prompt lists at most 200 tool names (`src/farmbench/providers/prompt.ts#MAX_PROMPT_TOOL_NAMES` = 200, line 217) and prioritises only: enabling tools from alerts/deadlines/notices/herd care, `EXPANSION_TOOL_NAMES`, `INFORMATION_DOMAIN_TOOL_NAMES`, and tools named by visible levers (`visibleToolNames`, lines 321–371, lever loop at 360–362).

- `get_profit_levers` is **not** in `INFORMATION_DOMAIN_TOOL_NAMES` (`src/farmbench/tools/registry.ts` lines 221–229 lists the info-* tools, `get_info_network`, `get_observation`, `manage_consultation`, `request_consultation`).
- It is **not** in `EXPANSION_TOOL_NAMES` (`prompt.ts` lines 236–268).
- The registry contains 517 tools (`docs/reference/tools.json` `toolCount`), and 502 registered entries have an `order` below 151.5 (static count over `src/farmbench/tools`; `get_profit_levers` is one of the last entries). The 200-name slice is filled long before its registry position.

Consequence for the persona: a native tool-calling agent still receives the complete schema surface, but a text-only agent (the prompt explicitly claims text-only support) sees only the eight observation levers and cannot discover the 63-row catalog or the additional available levers. This is exactly the surface the doc says replaces the truncated slice.

**Fix:** add `get_profit_levers` to `INFORMATION_DOMAIN_TOOL_NAMES` (or a dedicated `LEVER_DISCOVERY_TOOL_NAMES` set consumed by `visibleToolNames`), and add a text-prompt test asserting the name survives a 200-name slice on the canonical opening. The same protection should cover `get_observation` (already present) so discovery is symmetric.

## What still works despite the defect

A native tool caller can call `get_profit_levers` in any phase; `get_observation` is always exposed. The tool-exposure stage itself passes for `get_observation`; the discovery gap is in the bounded text rendering, not in registration or dispatch.

## Verdict

**Pass with a discovery gap (ORF-11).** `get_observation` is genuinely exposed and reachable. `get_profit_levers` is exposed to native callers but effectively invisible to text-only callers.
