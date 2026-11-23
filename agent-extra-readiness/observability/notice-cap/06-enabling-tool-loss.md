# Stage 6 — Enabling-tool loss

## Question

Can a dropped notice be the one carrying an enabling tool, given notices have no severity field?

## Intended contract (docs)

`lat.md/tools.md#Observations` says work orders surface as alerts naming `activate_work_order`, and that the observation exposes notices with enabling context. `lat.md/tool-domains.md#Work-order tools` documents that activation results carry an `enablingTool:'activate_work_order'`. The audit's suspected seam: `noticeCount` reports the total while the view keeps the last 100 sorted by id, so a dropped notice may carry the enabling tool and there is no severity field to prioritize survivors.

## What works

- The enabling annotation is real where published: `src/farmbench/engine/observe.ts#noticeEnablingTool:2165-2179` maps `AUTOMATION_EXECUTED→get_action_capacity`, `OVERDUE_ORDER`/`CROP_SETTLEMENT_FAILED→get_work_order_resume`, `MACHINE_BREAKDOWN→repair_machine`, `ELEVATOR_REJECTED→manage_storage`; `buildObservation:1009-1019` attaches it to each visible notice.
- `--seed 1` probe (`noticecap.ts` stage6): 365 `AUTOMATION_EXECUTED` notices carrying `enablingTool:'get_action_capacity'`; 37 survive the 100-cap and 328 are dropped. The first, `NOTICE-AUTO-0-1-0` (day 1, tick 4), is dropped. `noticeCount` still counts all 822 notices.

## What is broken or missing for an AI agent

- **Enabling-tool notices are lost at the cap with no priority signal.** 328/365 actionable notices vanish from the observation. Probe `prompt-trim.ts` closes the loop: at season end the provider prompt shows 25 notices, **0** with `enablingTool` (`window.trimmedSections` includes `notices`). A model playing a full season never sees an enabling-tool notice at decision time, even though 37 survive the 100-cap. This is finding F1.
- **The recovery path loses the hint.** `invokeTool(session,'get_notices',{})` returns raw keys `[id,day,yearIndex,phase,code,message]`; probe `raw-notices.ts` confirms the same `NOTICE-AUTO-0-1-0` has `hasEnablingTool:false` there while `get_observation` gives it `enablingTool:'get_action_capacity'`. An agent can retrieve the dropped notice but must infer the action from free text (F2).
- **Two mappings are dead.** Across 822 notices, `MACHINE_BREAKDOWN` and `ELEVATOR_REJECTED` occur 0 times as notice codes; grep shows they are tool result codes only (`tool-codes.ts:144`, `tools/registry/markets.ts:363`). The `repair_machine` and `manage_storage` notice-level hints can never fire (F3). Work-order alerts still name `repair_machine` (`observe.ts:910`), which is the live path, but that is a different channel with its own 25-item alert trim.
- No severity at either layer (`stage2`: `stateNoticeHasSeverity:false`, `observationNoticeHasSeverity:false`), so there is nothing to sort by when slots are scarce.

## Fix

1. Retain enabling-tool notices across both truncations: prioritize `noticeEnablingTool(code) !== undefined` in `buildObservation`'s slice and in `buildDayPrompt`'s trim; add severity to survive future prioritization.
2. Export and reuse the enabling projection in `get_notices` so the full-history path carries `enablingTool`.
3. Delete the two dead cases or emit those notice codes at the breakdown/rejection sites; add a test that every `noticeEnablingTool` case has a producer.

## Evidence citations

`src/farmbench/engine/observe.ts#noticeEnablingTool:2165-2179`, `#buildObservation:1006-1021,1231`, `#AlertObservation:296-305`, `#alertPriority:2182-2187`; `src/farmbench/tools/registry/observe.ts#get_notices:385-407`; `src/farmbench/tools/tool-codes.ts:144`; `src/farmbench/tools/registry/markets.ts:363`; probes `noticecap.out.json#stage2,stage6`, `raw-notices.out`, `prompt-trim.out`.
