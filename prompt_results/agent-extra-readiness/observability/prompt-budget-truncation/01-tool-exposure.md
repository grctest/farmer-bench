# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `get_observation` and every enabling tool are registered (`src/farmbench/tools/registry/*`), so a scripted run can read and act.
- The prompt's `Available tools:` line lists the phase-available names through
  `src/farmbench/providers/prompt.ts#visibleToolNames` (prompt.ts:321-370), capped
  at `MAX_PROMPT_TOOL_NAMES = 200` (prompt.ts:217), with enabling tools named by
  severity-ranked alerts, deadlines, notices and due herd care front-loaded
  before expansion levers and the generic tail.
- Native tool schemas carry the complete surface even when the text line is capped
  (`lat.md/providers.md#Prompt module`).
- `ScriptedProvider` and `MockProvider` are deterministic in-process adapters
  (`src/farmbench/providers/scripted.ts`, `mock.ts`), so a fixed-seed run needs no live provider.

## What is broken or missing

- The text tool line is a hard 200-name cap with no dropped count; a text-only
  model cannot tell that tools exist beyond the line (native schemas are the
  intended channel, but a text-only caller has no marker).
- Enabling tools are front-loaded, but only those reachable from the ranked
  alerts/deadlines/notices that survive earlier stages.

## Fix

- Append a `(+N more tools; see native schema)` marker when the cap binds, and
  carry dropped enabling-tool names in the window record.
