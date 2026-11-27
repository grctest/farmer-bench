# Stage 4 — Severity order

## Question

Do critical/high alerts actually outrank warnings, both in the merged observation and in what the provider sees after context-window trimming?

## Intended contract (docs)

`lat.md/tools.md#Observations` describes alerts as compact agent-visible truth and names a high-severity finance alert. The audit prompt states the guarantee directly: "critical alerts outrank warnings, ... a critical late-domain alert still appears." `lat.md/simulation.md#Phase clock` and `lat.md/design-decisions.md#Hash order` require a stable, explicit ordering.

## What works

- The fan-in comparator `alertPriority` (`src/farmbench/engine/observe.ts:2182-2187`) ranks `high` above `medium` above `low` above unlabeled, then breaks ties with `compareCodeUnits`. Both the base list (line 920) and the merged list (line 970) use it.
- A seed-1 critical zone stress (pest 0.95) produces a `ZoneAlert` with severity `'critical'` from `buildZoneAlerts` (`zone-observability.ts#buildZoneAlerts:469`) and lands at **index 0** of the merged alerts after `zoneBriefingAlerts` maps it to `'high'` (derived probe). So "critical reaches the top of the fan-in" is true when the list is small.
- In the unmodified 1460-tick seed-1 season, no severity inversion was observed (`alertPriorityViolationsAcrossAllTicks: 0`); the defect needs a trigger (a payable wall or >25 alerts).

## What is broken or missing for an AI agent

- **Post-sort append** (`observe.ts:1338`): the `high` `cash_flow:payable_wall` alert is appended after the sort and appears at index 3 of 4, below two `low` events. Probe order: `[zone high, low, low, cash high]`.
- **Tail-cap inversion** (`src/farmbench/providers/prompt.ts#buildDayPrompt:323-325`): `value.alerts.slice(-25)` keeps the last 25 of a high→low sorted list. Derived probe with 42 raw alerts:
  - raw: 42 alerts, 2 `high` (critical zone at head, cash at tail), 40 `low`;
  - prompt: 25 alerts, 1 `high` (the tail cash alert), **critical zone alert absent**;
  - `window.trimmedSections: ["alerts","events"]`, `overflow: true`, `estimatedChars: 14849` against a 2500-char test window.
- The same tail-cap applies to `notices` (`prompt.ts:316-318`) and `postings` (`:347-355`); notices are sorted by id, so the most recent notices survive by accident of id ordering, not by relevance.
- The merged severity vocabulary has no `critical` tier: `AlertObservation.severity` is `EventState['severity']` = `'low'|'medium'|'high'` (`src/farmbench/engine/state/record-state.ts:69`). There is no numeric rank a late-domain critical can hold above `high`.

## Fix

1. Sort the final array in `buildObservation` after adding `cashFlowAlerts` (see stage 3 fix).
2. In `buildDayPrompt`, keep the head of the severity-sorted list (`slice(0,25)`) and record dropped ids in `PromptWindow`; alternatively reserve slots per severity band (e.g. 2 critical/high, 8 medium, 15 low).
3. Extend `EventState['severity']`/`AlertObservation.severity` with `'critical'` and add `alertPriority` rank `-1` for it; have `zoneBriefingAlerts` preserve `critical` rather than mapping to `high`.

## Evidence citations

`src/farmbench/engine/observe.ts#alertPriority:2182`, `:920`, `:970`, `:1338`; `src/farmbench/providers/prompt.ts#buildDayPrompt:320-326`, `:316-318`, `:347-355`; `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:465-478`; `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts:36-48`; `src/farmbench/engine/state/record-state.ts:69`; `--seed 1` probe fields `C_severityOrder`, `D_promptTrim`, `F_season.alertPriorityViolationsAcrossAllTicks`, `cleanSeverityOrder`.
