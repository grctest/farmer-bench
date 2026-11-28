# Tool budget

**Docs:** `lat.md/providers.md#Prompt module`, `lat.md/remediation-state.md#Agent observability`. **Source:** `providers/prompt.ts#visibleToolNames:253`, `providers/prompt.ts#MAX_PROMPT_TOOL_NAMES:175`, `engine/observe-alerts.ts:578-624`. Evidence `S`.

## Intended behaviour

The enabling tool for a buried critical item stays inside the 200-name text-prompt cap.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| More than 200 tool names | `visibleToolNames` returns `slice(0, 200)` (`prompt.ts:175,295`) `S` | guarded |
| Front-loading | Enabling tools from severity-ranked alerts, deadlines (by days-until) and notices are pushed first, then expansion levers, then the tail (`:262-295`) `S` | guarded |
| Registered references only | `pushActionable` ignores undefined/unavailable names; `noticeEnablingTool` validates registered references (`observe-alerts.ts:2318-2324`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
