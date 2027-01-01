# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, plus a fixed-seed local probe (`seed 1`).

## Evidence classes

- `runtime-probed` — `probe-truncated-observation.seed1.ts` executed with `bun` against the local engine and a stubbed provider (no live model). Raw output: `probe-truncated-observation.seed1.out`.
- `source-verified` — symbol and file anchors resolved in the current tree.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/providers/prompt.ts#buildDayPrompt` | yes | yes | yes | 12,000 default budget, trim steps, floor cut |
| `src/farmbench/providers/prompt.ts#truncatePromptToFloor` | yes | yes | yes | returns `null` when payload > budget |
| `src/farmbench/providers/prompt.ts#selectPromptAlerts` | yes | yes | yes | severity-first ranking + id dedupe |
| `src/farmbench/providers/prompt.ts#visibleToolNames` | yes | yes | no (module-private) | 200-name slice; `availableSet.has` check |
| `src/farmbench/providers/prompt.ts#MAX_PROMPT_TOOL_NAMES` | yes | yes | no | value `200` |
| `src/farmbench/providers/prompt.ts#MAX_PROMPT_ALERTS` | yes | yes | no | value `25` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | sorts alerts / deadlines before the cap |
| `src/farmbench/engine/observe-alerts.ts#alertPriority` | yes | yes | yes | critical 0, high 1, medium 2, low 3 |
| `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` | yes | yes | yes | value `100` |
| `src/farmbench/engine/observe-alerts.ts#noticeSeverity` | yes | yes | yes | exists but not published on `NoticeObservation` |
| `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | yes | yes | yes | canonical rejection vocabulary |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | phase + state admission filter |
| `src/farmbench/runner/observability.ts#applyObservability` | yes | yes | yes | 4 levels; pure copy; no truncation path |
| `src/farmbench/runner/observability.ts#observabilityReportKey` | yes | yes | yes | one-way grouping key |
| `src/farmbench/providers/session.ts#MIN_USABLE_PROMPT_CHARS` | yes | yes | yes | value `4000` |
| `src/farmbench/providers/session.ts#promptWindowEvidence` | yes | yes | no (module-private) | replay evidence recorded per transcript entry |
| `src/farmbench/providers/session.ts#runProviderDay` | yes | yes | yes | counts tool-schema chars against window |
| `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` | yes | yes | yes | 512 KiB bound; critical preview |

## Source files cited

- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/providers/prompt.ts` — present
- `src/farmbench/runner/observability.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/providers.md#Agent observability` | yes |
| `lat.md/providers.md#Prompt module` | yes |
| `lat.md/tools.md#Observations` | yes |
| `lat.md/tool-domains.md#Result codes` | yes |
| `lat.md/runner-internals.md#Turn transcripts` | yes |

## Runtime probe

Command, executed from this folder:

```sh
bun probe-truncated-observation.seed1.ts > probe-truncated-observation.seed1.out 2>&1
```

The probe builds a noisy seed-1 world by appending to a copy of the run state:

- 30 high-severity + 40 low-severity synthetic events,
- 150 notices (a `MACHINE_BREAKDOWN` notice at index 3 and another copy at index 149),
- 12 fish ponds carrying high-severity oxygen alerts with a `deadlineDay`.

It then exercises `buildObservation`, `buildDayPrompt` (default, floor, overflow and schema-char paths), `truncatePromptToFloor`, two `runProviderDay` stub invocations (default window and listed-context window) and the `noisy`/`delayed`/`missing` observability transforms. None of these mutate canonical state.

## Key probe observations

- `buildDayPrompt(noisySession, 0, 12000, { minPromptChars: 4000 })`: `truncated: true`, `promptChars: 11999`, `alertsDropped: 79`, `criticalAlertsDropped: 10`, `droppedCriticalAlertIdsTotal: 10`, `droppedDeadlineAlertIdsTotal: 16`, `droppedCriticalEnablingTools: ["manage_fish_pond","manage_livestock"]`.
- Same state with `maxObservationChars: 10`: `truncatePromptToFloor` returns `null` (real flood payload 5,709 chars > 4,000) → `promptChars: 95034`, `overflow: true`, no marker.
- `runProviderDay` with a listed `contextTokens: 4000` model: `toolSchemaChars: 1816083`, `maxPromptChars: 0`, outcome `context_overflow`.
- `runProviderDay` with the default window: outcome `completed`, transcript entry carries `truncated: true`, `alertsDropped: 79`, `criticalAlertsDropped: 10`, `droppedCriticalEnablingTools`.


## Summary

- Anchors checked: 3
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0

## Post-implementation verification (2026-12-31)

Commands were run from the repository root unless noted; the original
2026-12-29 evidence above is preserved unchanged.

| Command | Result |
|---|---|
| `cd prompt_results/testing-readiness/truncated-observation-farmer && bun probe-truncated-observation.seed1.ts > /tmp/probe-new.out 2>&1` | exit 0. `characterFloor.promptChars = 3931 <= 4000` with `truncated: true`; `realFloodFloorPayload.cutAt4000IsNull = false`; `dayLoopSchemaWindow.maxPromptChars = 12000`, `outcome = completed`; `floodedObservation.noticeHasSeverityField = true`, `highSeverityNoticeKept = true`; `noticeCapTrimmed.highSeverityNoticeKept = true`; `schemaTruncatedToolLine.moreSuffixPresent = true`. |
| `bun test tests/unit/providers/truncated-observation-farmer.test.ts` | 10 pass, 0 fail. |
| `bun test tests/unit/providers/p0-prompt-pipeline.test.ts` | 4 pass, 0 fail. |
| `bun test tests/unit/providers/provider-observability.test.ts` | 4 pass, 0 fail. |
| `bun test tests/unit/engine/wave4-observation-fixes.test.ts` | 9 pass, 0 fail. |
| `bunx biome check src/farmbench/engine/observe.ts src/farmbench/engine/observe-alerts.ts src/farmbench/engine/observe-views.ts src/farmbench/providers/prompt.ts src/farmbench/providers/session.ts` | 0 errors (7 pre-existing warnings, 1 info). |
| `bunx lat check` | No `lat.md/providers.md` errors; repo-wide check still reports 273 pre-existing errors unrelated to this change. |

Out-of-scope observation: `tests/unit/engine/enh-w43-observation-visibility.test.ts`
has one pre-existing failure (`previously unranked levers rotate into the top
eight for usable states`, opportunity selection) unrelated to the touched
prompt/notice paths.
