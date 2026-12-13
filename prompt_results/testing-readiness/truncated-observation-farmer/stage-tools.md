# Stage: tools

Design intent: `lat.md/providers.md#Prompt module` says `visibleToolNames` enforces a 200-name text-prompt cap, front-loading enabling tools named by severity-ranked alerts, deadlines, notices and due herd care. The prompt asks that `buildDayPrompt` keeps the enabling tool inside the cap.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | the text prompt lists tool names; native schemas remain complete. |
| Reachable | Yes | every day prompt. |
| Executed | Yes | `visibleToolNames` runs in `buildDayPrompt` (`src/farmbench/providers/prompt.ts:324-360`, `:494`). |
| Effective | Yes | the returned list is `[...actionable, ...expansion, ...tail].slice(0, 200)`. |
| Observable/recoverable | Yes | `MAX_PROMPT_TOOL_NAMES` is the cap; the tool section reports the count. |
| Settled/durable | N/A | derived every prompt. |
| Repeatable/economical | Yes | deterministic order from the ranked alerts/deadlines/notices. |

## Per-stage trace

- **Cap:** `MAX_PROMPT_TOOL_NAMES = 200` (`:212`), module-local.
- **Actionable order:** alerts sorted by `alertPriority` then id; deadlines in observation order; notices in observation order; due herd care adds `manage_livestock` (`:334-352`).
- **Placeholders:** `PLACEHOLDER_TOOL_NAMES` are filtered before the cap (`:331-333`).
- **Remainder:** expansion tools and profit levers fill `expansion`, everything else is `tail` (`:353-359`).
- **Truncation cut:** the character cut can remove the whole tool section, so `truncatePromptToFloor` keeps the critical payload; `EXPANSION_TOOL_NAMES` are front-loaded to survive the text cut where possible (`:230-260`, `:375-481`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/providers/prompt.ts#visibleToolNames`.
- **Evidence class:** source-verified.

## Notes

An enabling tool named by a critical alert is pushed before any expansion or tail name, so it survives the 200-name slice. One hygiene issue: the constant is not exported although `lat.md/providers.md:61` links it (F46-3).
