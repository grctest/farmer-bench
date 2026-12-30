# 04 — Reachability and replay evidence

## Scope

A buried critical item must still be accompanied by the tool that remedies it, and the truncated view must be preserved for replay.

## Design intent

- `lat.md/providers.md#Agent observability` — `truncatePromptToFloor` retains dropped critical alerts with enabling tools, and `PromptWindow` publishes their deduplicated ids as `droppedCriticalEnablingTools`.
- `lat.md/runner-internals.md#Turn transcripts` — transcript entries carry prompt window evidence; `boundToolResultData` keeps a bounded critical preview for oversized read results.
- Code: `src/farmbench/providers/prompt.ts#truncatePromptToFloor`, `src/farmbench/providers/session.ts#promptWindowEvidence`, `src/farmbench/runner/observability.ts`, `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`.

## 4.1 Reachability — `runtime-probed` (partial)

In the flooded state with `minPromptChars: 4000`:

- Window: `droppedCriticalEnablingTools: ["manage_fish_pond","manage_livestock"]`.
- Floor payload: `criticalEnablingTools: ["manage_fish_pond","manage_livestock"]` plus `droppedCritical` entries that each carry `id`, `message`, `deadlineDay` and `enablingTool`.
- `manage_livestock`, `manage_fish_pond` and `repair_machine` all appear in the 200-name `Available tools:` slice.
- `truncatePromptToFloor` on a synthetic 12-alert dropped list returns a 3,999-char prompt whose `criticalEnablingTools` includes `repair_machine` and `manage_storage`, with 8 `droppedCritical` and 8 `nearestDeadlines`.

Two gaps:

1. **Embedded-action hint**: `manage_poultry action=register` is never promoted by `visibleToolNames` because the membership check uses the composite string (see `02-tool-name-budget.md`). Its alert still names the remedy in its message, and native schemas retain the tool.
2. **Head cut bisects the tool line**: `truncatePromptToFloor` cuts `prompt.slice(0, budget - needed)` at an arbitrary character, not a line boundary. When the head falls inside the `Available tools:` line, the line loses its `(+N more in native schemas)` suffix and, with a smaller budget, can end mid-name. Observed: with a discovered window on the baseline state, the prompt was `3999` chars and the tool line showed 136 of 200 names, ending at `get_action_capacity`, with `moreSuffixPresent: false`. The native schemas still carry the full 520-tool surface and the floor JSON restates critical enabling tools, so a native caller is still reachable; a text-only caller loses the explicit "more in native schemas" disclosure.

## 4.2 Replay evidence — `runtime-probed` / `source-verified` (partial)

`src/farmbench/runner/observability.ts` has no truncation-specific path; the truncated view is preserved by the session transcript evidence, not by the observability transform:

- `promptWindowEvidence` (`src/farmbench/providers/session.ts`) records per transcript entry: `budgetChars`, `maxPromptChars`, `toolSchemaChars`, `outputReserveChars`, `truncated`, `trimmedSections`, `alertsDropped`, `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools`.
- Observed in the default-window `runProviderDay` stub: outcome `completed`, transcript entry `truncated: true`, `alertsDropped: 79`, `criticalAlertsDropped: 10`, `droppedCriticalEnablingTools: ["manage_fish_pond","manage_livestock"]`.
- In the discovered-window run: outcome `context_overflow`, transcript entry has `toolSchemaChars: 1816083`, `maxPromptChars: 0`, `truncated: false`.

Replay gaps:

- `promptWindowEvidence` omits `droppedCriticalAlertIdsTotal`, `droppedDeadlineAlertIdsTotal`, `droppedCriticalEnablingToolsTotal` and `unobservableCriticalAlerts`; a replay sees the 8-entry capped id lists without the totals.
- Observability levels do capture withheld critical alerts on the window: `delayed` → `windowUnobservableCriticalAlerts: 8`, `missing` → `5`; each is `presentInPrompt: false` with its enabling tool. No silent disappearance there.

## State changes, rejection codes, score effects

None. `buildDayPrompt` and `applyObservability` are read-only projections; the probe never mutated canonical state. The stubbed dispatch calls returned domain statuses (`OK`, `NOT_FOUND`, `VALIDATION_ERROR`), not `UNKNOWN_TOOL`/`PHASE_NOT_ALLOWED`, confirming the enabling tools are wired.

## Verdict

**Partial.** Reachability holds for plain enabling tool names and the window/transcript records the critical enabling tools, but the embedded-action hint is not prioritised, the floor cut can damage the tool line, and the transcript omits the dropped totals and unobservable-alert records.

