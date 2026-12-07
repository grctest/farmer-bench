# Stage 7 - Enabling-tool survival

Confirm the tool named by that deadline (e.g. `activate_work_order`, `repair_machine`) still appears in the tool line.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Enabling tools lead the name slice | Pass | `visibleToolNames` (`prompt.ts:331-347`) |
| Deadline enabling tools included | Pass | loop over `observation.deadlines` (`:345-347`) |
| Tool line built from untrimmed observation | Pass | `:634-636` uses `observationForPrompt` |
| 200-name cap | Pass | `MAX_PROMPT_TOOL_NAMES` (`:210,325,365`) |
| Native schemas carry the full surface | Pass | docs `providers.md:68`; `providerToolsForSession` |
| Registration of named tools | Pass | `scheduler.ts:373`, `machinery-repair.ts:47` |

## Trace

- Because the tool line is rendered from `observationForPrompt` - the pre-trim, severity-ranked view - trimming the observation body cannot evict a tool that a deadline or alert named. Those names are pushed into the actionable list before expansion levers and the generic tail, and the slice is capped at 200.
- If more than 200 tools are available, the tail is cut, but the actionable names lead, so the deadline's tool survives.
- This stage is fully functional on the source path; no probe was run.
