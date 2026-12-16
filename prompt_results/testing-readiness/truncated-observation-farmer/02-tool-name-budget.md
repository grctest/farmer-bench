# Tool-name budget

## What the design promises

- `lat.md/providers.md#Agent observability`: `visibleToolNames` enforces `MAX_PROMPT_TOOL_NAMES` = 200, front-loading enabling tools named by severity-ranked alerts, deadlines, notices and due herd care before expansion levers and the generic tail.
- `lat.md/tools.md#Tool contracts and perception`: a tool hint must resolve to a registered tool, so a text-only agent never follows a phantom id.

## What the code does (source-verified)

- `src/farmbench/providers/prompt.ts#visibleToolNames` starts from `availableTools(session)` (registry-admitted names), then pushes, in order:
  1. `enablingTool` of every alert, sorted by `alertPriority` then id;
  2. `enablingTool` of every deadline;
  3. `enablingTool` of every notice;
  4. `manage_livestock` when any herd has due care;
  5. `EXPANSION_TOOL_NAMES` and `INFORMATION_DOMAIN_TOOL_NAMES`, then `visibleProfitOpportunities(state)` tools;
  6. the remaining available tools.
- `pushActionable` checks membership in `availableSet` first, so a hint naming an unavailable tool never consumes a slot. This is the guard that makes the 200-name slice reachable: the buried critical item's tool is placed by alert rank, before any generic tool.

## Verdict

PASS. The one soft spot is ordering inside the notice loop: `observation.notices` is id-sorted (see 03), so notices are not severity-ranked before their enabling tools claim slots; alerts and deadlines, the decision-critical sources, are ranked.
