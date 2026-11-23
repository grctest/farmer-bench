# Stage 2 — Notice production

## Question

Which systems emit notices, how does `uniqueNoticeId` mark each event, and do notices carry any severity?

## Intended contract (docs)

`lat.md/core-primitives.md#Identifiers` says `uniqueNoticeId` "suffixes repeated notice bases so several notices emitted in one tick cannot collide at the uniqueness invariant." `lat.md/state-seams.md#Field and records` says `record-state.ts` holds events, notices, programs, evidence and scheduled items. `lat.md/tools.md#Observations` describes notices as one of the projected records. `lat.md/scheduler.md#Standing night automations` documents that `runNightAutomations` executes enabled rules and emits notices.

## What works

- `src/farmbench/core/ids.ts#uniqueNoticeId:128-133` delegates to `uniqueId:113-122`: it returns the base if unused, else `base-2`, `base-3`, … against the supplied list. `--seed 1` pure probe: `uniqueNoticeId('X',[{id:'X'},{id:'X-2'}]) = 'X-3'`, `uniqueNoticeId('Y',…) = 'Y'`, repeated calls are deterministic.
- Notice production is real and pervasive: dozens of `uniqueNoticeId` call sites (grep finds ~65 matches including imports/definition) plus many literal-id emitters across `src/farmbench/engine/**` and `src/farmbench/tools/**` (e.g. `src/farmbench/engine/machinery-system.ts:303-312` `NOTICE-SAFETY-${year}-${day}`, `src/farmbench/engine/automation.ts:136-146` `IRRIGATION_POWER_UNAVAILABLE-…`, `src/farmbench/engine/scheduler/index.ts:1004-1010` `NOTICE-AUTO-…`).
- `--seed 1` probe (`noticecap.ts` stage2): `invokeTool(session,'set_automation',{ruleType:'frost_heater',herdId:'H-001'})` → `ok:true`; the night tick emits `AUTOMATION_EXECUTED` notice `NOTICE-AUTO-0-1-0` first seen at tick 4; the season produces **365** such notices (one per night, ids `NOTICE-AUTO-0-{day}-0`).
- `NoticeState` shape is exactly `[id, day, yearIndex, phase, code, message]` (`src/farmbench/engine/state/record-state.ts#NoticeState:33-41`); `NoticeObservation` adds `date` and optional `enablingTool` but no severity (`observe.ts:308-320`). Probe: `stateNoticeHasSeverity:false`, `observationNoticeHasSeverity:false`.

## What is broken or missing for an AI agent

- **No severity exists at either layer.** `NoticeState` and `NoticeObservation` have no `severity` field, while `AlertObservation` does (`observe.ts:296-305`) and `alertPriority` sorts alerts by severity (`observe.ts:2182-2187`). When the cap discards notices, there is no signal for which ones mattered. This is the load-bearing condition for finding F1.
- `noticeEnablingTool` (`observe.ts:2165-2179`) is a private function with exactly one caller (`buildObservation:1009`), mapping only five codes; most notice codes (e.g. `SAFETY_INCIDENT`, `WELLBEING`, `TAX`, `COLD_STRESS`) never receive an `enablingTool`, even when their `message` names an action.
- Two mapped codes are never emitted as notices (F3): `MACHINE_BREAKDOWN` exists only as a tool result code in `src/farmbench/tools/tool-codes.ts:144`; `ELEVATOR_REJECTED` exists only as a tool result code in `src/farmbench/tools/registry/markets.ts:363` (and checks in `scripted.ts`/`lifecycle-drivers.ts`). Probe across 822 notices: 0 of each.

## Fix

1. Add an optional `severity?: 'high'|'medium'|'low'` to `NoticeState` and `NoticeObservation`, populate it at the emitter sites named by the docs (e.g. incident, machine-breakdown, overdue notices), and sort the capped slice by `(severity, id)` so critical notices survive truncation.
2. Export `noticeEnablingTool` and apply it wherever notices are published (`get_notices`, `buildDayPrompt`), or replace the five-case switch with a data table driven by notice `code`.
3. Remove the two dead switch cases, or actually emit notices with those codes at the breakdown/rejection sites.

## Evidence citations

`src/farmbench/core/ids.ts#uniqueNoticeId:128-133`, `#uniqueId:113-122`; `src/farmbench/engine/state/record-state.ts#NoticeState:33-41`; `src/farmbench/engine/observe.ts#NoticeObservation:308-320`, `#noticeEnablingTool:2165-2179`, `#alertPriority:2182-2187`; `src/farmbench/engine/automation.ts#runNightAutomations:58-283`; `src/farmbench/engine/scheduler/index.ts:1004-1010`; probes `noticecap.out.json#stage2,stage6`, `explore.out`.
