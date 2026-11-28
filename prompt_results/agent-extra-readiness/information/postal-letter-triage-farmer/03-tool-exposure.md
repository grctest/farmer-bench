# Stage 3 — Tool exposure

**Question:** are the letter-routing and lab-report tools registered, routed and callable under `--seed 1`?

## What works (including a now-fixed item)

- `lettersToolEntries` (`src/farmbench/tools/registry/letters.ts#lettersToolEntries`) is spread into `TOOL_REGISTRY` at order 92.1, domain `observe`, phase `M/A/E`, with no `placeholder`, `available` or `prerequisite` gate, so `availableToolsForState` admits it in those phases. Live chain: entry → `TOOL_REGISTRY` → `availableToolsForState` (`registry.ts:714-733`) → dispatcher `invokeTool`. **[source-verified]**
- **NOW FIXED:** the earlier HIGH finding that `manage_mail`'s generated schema could not express `letterId`/`toolName`/`flagged`/`count` is resolved. The entry now declares a hand-written `inputSchema` (`registry/letters.ts:79-92`) listing all eight keys, and `src/farmbench/tools/input-schema-fallbacks.json#tools.manage_mail` mirrors them; `p10/p90`-style rejection no longer applies to this tool. A native agent can now open, flag and route a letter. **[source-verified]**

## What is broken / missing

- No residual blocker at the schema/registration layer. Callability under `--seed 1` is inferred from the ungated definition plus the live registry chain, not from a runtime probe (bun unavailable). **[source-verified]**

## How to fix

- None at this stage. Keep the hand-written `inputSchema` in lockstep with the handler's `stringArgAny` reads (`registry/letters.ts:100-178`) to prevent regression.
