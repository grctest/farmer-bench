# Stage 7 — Enabling-tool survival

## Question

Does the tool named by the approaching deadline still appear in the text tool line after trimming?

## Intended contract (docs)

`lat.md/tools.md#Observations` (19–25) states that proposed work orders surface as `work_order` alerts naming `activate_work_order` with machine and operator, and that a machine-breakdown pause surfaces an alert naming both `repair_machine` and `activate_work_order` as an explicit recovery path. `lat.md/providers.md#Prompt module` (37–41) documents the cheat-sheet entries for `activate_work_order`, `repair_machine`, `store_grain`, `haul_load` and `schedule_delivery`, and the 200-name text tool line. `lat.md/tool-domains.md#Schema fallbacks` (31–35) says fallback schemas expose handler arguments so native callers can send real arguments.

## What works

- On the fixed `--seed 1` day-340 observation, every deadline `enablingTool` is present in the rendered `Available tools:` line: `report_crop_loss` (available index 66), `pay_estimated_tax` (64), `file_tax_return` (70), `get_upcoming_obligations` (86) — probe `presentInTextLine` all `true`.
- The work-order recovery tools named by the protocol are present too: `activate_work_order` (index 26) and `repair_machine` (142); `get_observation` is index 0. The core-argument cheat-sheet (`CORE_TOOL_ARGUMENTS`, `prompt.ts:102-141`) includes `activate_work_order(id,machineId,operatorId)` and `resume_work_order(workOrderId,machineId,operatorId)`.
- `visibleToolNames` (`prompt.ts:166-177`) does prioritize: it puts `EXPANSION_TOOL_NAMES` (146–163) and all `visibleProfitOpportunities(...).tool` names first, then the remaining available tools in registry order, so the highest-value expansion/profit tools always survive the cut.
- Native tool schemas remain complete via `providerToolsForSession` (`prompt.ts:470-489`); the 200-name cap is a text-surface limitation only.

## What is broken or missing for an AI agent

- The text cut is unconditional and unrelated to the observation: 406 tools available on seed 1, only 200 named (probe). There is no step that says "these tools are named by a deadline/alert/notice in this prompt — keep them".
- Real enabling tools for state-backed deadlines fall past the cut and are **absent** from the seed-1 text line: `refuel` (available index 211), `get_power_status` (232), `file_labour_compliance` (297) — probe results all `false`. These are the tools named by `power:outage_end`, `fuel:generator` and `labour_filing:*` deadlines (`observe.ts#namedDeadlines:1883-1909, 1840-1859`). When those seams are active, a text-only caller cannot discover the recovery action even though the deadline itself is in the body.
- `noticeEnablingTool` (`observe.ts:2165-2179`) exposes `repair_machine`, `get_action_capacity`, `get_work_order_resume`, `manage_storage` on notices, but those names are dropped from the text line by the same uncapped logic; the notice text still names them, so a reader of the JSON body can recover the name — a text-only agent using just the tool line cannot.
- Alert `requires` fields (`AlertObservation.requires`, `observe.ts:303-305`) are never fed into `visibleToolNames`, so `terminate_intercrop`, `get_task_queue`, `verify_task`, `harvest_fish_pond` and similar recovery tools are prioritized only if they happen to be expansion/profit tools or land in the first 200.

## Fix

1. Pass the current `Observation` into `visibleToolNames` and add every `deadlines[].enablingTool`, `alerts[].requires`, `notices[].enablingTool` and `opportunities[].tool` to the priority set before slicing to 200.
2. When `toolMode` is `'session'` (no native schemas), emit all available tool names or a dedicated `Enabling tools:` line that is never capped.
3. Add a fixed-seed regression test that every deadline enabling tool and every alert `requires` value appears in the prompt text after trimming; include the seed-1 `refuel`/`get_power_status`/`file_labour_compliance` case as a failing baseline.

## Evidence citations

`src/farmbench/providers/prompt.ts#visibleToolNames:166-177`, `#EXPANSION_TOOL_NAMES:146-163`, `#CORE_TOOL_ARGUMENTS:102-141`, `MAX_PROMPT_TOOL_NAMES:144`, `#providerToolsForSession:470-489`; `src/farmbench/engine/observe.ts#AlertObservation:295-305`, `#namedDeadlines:1883-1909`, `#noticeEnablingTool:2165-2179`; seed-1 probe fields `exposure.availableToolCount:406`, `exposure.visibleToolLineCount:200`, `deadlineTools.presentInTextLine` (all true), `textLine{refuel:false,get_power_status:false,file_labour_compliance:false}`.
