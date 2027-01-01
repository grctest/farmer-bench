# Findings and fixes

Re-derived on 2026-12-29 from the current tree and the fixed-seed probe for `prompts/testing_prompts/46-truncated-observation-farmer.md`. Evidence classes: `runtime-probed` (see `probe-truncated-observation.seed1.out`) plus `source-verified`.

Ranked by severity.

## 1. High — the 4,000-character floor cannot hold the critical payload under flood

**Where:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor`.

`truncatePromptToFloor` serialises the whole `critical` JSON (8 critical alerts, 8 dropped critical alerts, 8 dropped warnings, 7 deadlines, 8 nearest deadlines, message text and per-alert `data`) and then returns `null` when `budget <= needed`. With the flooded seed-1 state the payload alone is 5,709 characters, so a 4,000-character floor returns `null`; `buildDayPrompt` then leaves the 95,034-character prompt and `runProviderDay` ends with `context_overflow` (`truncated: false`). The floor therefore is not a guarantee, and the agent gets no call at all.

**Fix:** in `truncatePromptToFloor`, make the payload fit progressively instead of returning `null`:
1. drop `droppedWarnings` and `nearestDeadlines` first;
2. shrink the retained `criticalAlerts` / `droppedCritical` / `deadlines` slices (8 → 4 → 2 → 1);
3. if still too large, replace `message` with a bounded prefix and keep `id` + `enablingTool` + `deadlineDay`.
Return `null` only when even the single highest-severity `{id, enablingTool}` record plus the marker exceeds the budget. Add a regression test asserting `truncatePromptToFloor` at `MIN_USABLE_PROMPT_CHARS` never returns `null` for 30 high + 12 deadline alerts.

## 2. High — tool-schema chars force `maxPromptChars = 0` for every discovered window

**Where:** `src/farmbench/providers/session.ts#runProviderDay` (`toolSchemaChars = JSON.stringify(tools).length`).

`providerToolsForSession` returns 520 tools serialising to 1,816,083 characters. When the context source is discovered (any `listModels` result), that whole JSON is subtracted from the window (`16,000` chars for a 4,000-token model), leaving `maxPromptChars = 0`. Every prompt is then forced onto the 4,000 floor, and the flooded world hits finding 1 (`context_overflow`).

**Fix:** bound the schema reservation rather than counting the full pretty-printed JSON — for example count a compact schema footprint (name + required keys + input-schema property keys), or cap the reservation at a fixed fraction of `maxChars` (e.g. 25%). Alternatively keep the prompt budget independent of the native tool-schema size and only report `toolSchemaChars` as evidence. Add a test with `providerToolsForSession` on seed 1 asserting `maxPromptChars > 0` for a 4,000-token window.

## 3. High — the 25-notice cap does not prioritise severity

**Where:** `src/farmbench/providers/prompt.ts` (trim step named `notices`, `value.notices.slice(-25)`), `src/farmbench/engine/observe-views.ts` (notice slice and mapping), `src/farmbench/engine/observe.ts#NoticeObservation`.

`NoticeObservation` has no `severity` field; the mapping drops it even though `src/farmbench/engine/observe-alerts.ts#noticeSeverity` and `noticeEnablingTool` compute one. `observation.notices` is sorted by `byId`, so `slice(-25)` (prompt) and `.slice(-MAX_OBSERVED_NOTICES)` (engine) keep the lexicographically last ids regardless of severity. Observed: an early `MACHINE_BREAKDOWN` (high) is dropped while low `FUEL_RESERVE_LOW` notices survive; moving the high notice last makes it survive.

**Fix:**
1. add `readonly severity?: 'low' | 'medium' | 'high'` to `NoticeObservation` and populate it in the `observe-views.ts` notice mapping via `noticeEnablingTool(notice).severity ?? noticeSeverity(notice.code)`;
2. rank notices by the same `alertPriority`/severity scale before slicing in both the engine `MAX_OBSERVED_NOTICES` cap and the prompt `notices` trim step (use stable `byId` tie-break);
3. add a regression test where an early high-severity notice survives the 25-notice cap and an early low-severity notice does not.

## 4. Medium — embedded-action enabling tools are never promoted into the 200-name slice

**Where:** `src/farmbench/providers/prompt.ts#visibleToolNames` (`availableSet.has(name)`), alert sources such as `src/farmbench/engine/poultry.ts` (`enablingTool: 'manage_poultry action=register'`).

`visibleToolNames` checks the whole string against the available tool-name set. A hint like `manage_poultry action=register` never matches, so the real tool is not front-loaded and can fall past the 200-name cap; in the flooded prompt it is the only alert enabling tool missing from the slice.

**Fix:** normalise before the membership test in `visibleToolNames`:

```ts
const parsed = parseToolReference(name);
if (!availableSet.has(parsed.tool)) return;
actionable.push(name);
```

(`parseToolReference` is already exported from `src/farmbench/engine/enabling-tool-integrity.ts`.) Also consider publishing the plain tool name plus a separate `action` field on `AlertObservation.enablingTool` so a text-only caller does not pass the composite string to `invokeTool` (which would be `UNKNOWN_TOOL`).

## 5. Medium — the floor cut can bisect the `Available tools:` line

**Where:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor` (`prompt.slice(0, budget - needed)`).

The head is cut on a character index, not a line boundary. When the cut lands inside the tool line, the `(+N more in native schemas)` disclosure is lost and the line can end mid-identifier; the retained names drop from 200 to ~136. Native schemas still cover the surface and the floor JSON lists critical enabling tools, but text-only callers lose the explicit overflow hint.

**Fix:** choose the cut point at the start of the first section that does not fit (or the last newline before the limit), and always re-emit the `Available tools:` count/overflow suffix inside the preserved payload.

## 6. Low — replay evidence omits totals and unobservable critical alerts

**Where:** `src/farmbench/providers/session.ts#promptWindowEvidence`, `src/farmbench/providers/observability.ts#applyObservability`.

`promptWindowEvidence` records `droppedCriticalAlertIds`, `droppedDeadlineAlertIds` and `droppedCriticalEnablingTools` but not `droppedCriticalAlertIdsTotal`, `droppedDeadlineAlertIdsTotal`, `droppedCriticalEnablingToolsTotal`, nor `unobservableCriticalAlerts`. A replay cannot tell 8 dropped deadlines from 16, or that a reduced observability level withheld critical alerts (the window holds `unobservableCriticalAlerts` with `presentInPrompt: false`, but the transcript drops it).

**Fix:** add the three `*Total` fields and `unobservableCriticalAlerts` to `promptWindowEvidence` in `session.ts`; `applyObservability` itself stays pure.

## What is working

- Severity ordering in `buildObservation` (`alertPriority` then `byId`) and `selectPromptAlerts`.
- 12,000-character default trim and `(+N more in native schemas)` disclosure when the head is not cut mid-line.
- 200-name cap front-loading plain-id enabling tools from alerts, deadlines, notices, herd care, expansion and information-domain sets.
- Floor payload retention of `criticalAlerts`, `droppedCritical`, `criticalEnablingTools` and `nearestDeadlines` when the payload fits.
- Transcript window evidence for `truncated`, `budgetChars`, `maxPromptChars`, `alertsDropped`, `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedDeadlineAlertIds` and `droppedCriticalEnablingTools`.
- `delayed` / `missing` observability record `unobservableCriticalAlerts` on the window rather than hiding them.

## Implementation status (2026-12-31)

All six findings are implemented in the shared source tree and verified by
`tests/unit/providers/truncated-observation-farmer.test.ts` plus a fresh run of
`probe-truncated-observation.seed1.ts`.

| # | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| 1 | High | Implemented and verified | `src/farmbench/providers/prompt.ts#truncatePromptToFloor`, `FLOOR_PAYLOAD_DETAILS`, `boundedToolsLine`, `cutPromptAtLineBoundary` | Tests: `4,000-character floor under alert flood` (both cases). Probe: `characterFloor.promptChars = 3931 <= 4000`, `truncated: true`; `realFloodFloorPayload.cutAt4000IsNull = false`; `floorPayloadRetainsDroppedEnablingTools.cutLength = 4000`. |
| 2 | High | Implemented and verified | `src/farmbench/providers/prompt.ts#estimateToolSchemaReservation`, `MAX_TOOL_SCHEMA_WINDOW_SHARE`; `src/farmbench/providers/session.ts#runProviderDay` | Tests: `bounded tool-schema accounting` (2 cases). Probe: `dayLoopSchemaWindow.outcome = completed`, `maxPromptChars = 12000`, `toolSchemaChars = 4000` (bounded compact reservation). |
| 3 | High | Implemented and verified | `src/farmbench/engine/observe.ts#NoticeObservation` (`severity`), `src/farmbench/engine/observe-views.ts` notice mapping + severity-ranked slice, `src/farmbench/engine/observe-alerts.ts#noticePriority`, `src/farmbench/providers/prompt.ts#trimPromptNotices` | Tests: `severity-ranked notice caps` (2 cases). Probe: `floodedObservation.noticeHasSeverityField = true`, `highSeverityNoticeKept = true`; `noticeCapTrimmed.firstNoticeId = NOT-003` (early high-severity notice survives). |
| 4 | Medium | Implemented and verified | `src/farmbench/providers/prompt.ts#visibleToolNames` (uses `parseToolReference`) | Test: `manage_poultry is promoted from a composite alert hint`. Probe: prompt's `Available tools:` line now includes `manage_poultry` and `manage_water_ops`. |
| 5 | Medium | Implemented and verified | `src/farmbench/providers/prompt.ts#cutPromptAtLineBoundary`, `boundedToolsLine`, `availableToolsLineInPrompt` | Test: `line-safe floor cuts`. Probe: `schemaTruncatedToolLine.moreSuffixPresent = true`, `toolsLineCount = 54`. |
| 6 | Low | Implemented and verified | `src/farmbench/providers/session.ts#promptWindowEvidence` and `TranscriptEntry`; `src/farmbench/providers/prompt.ts#buildDayPrompt` always emits `*Total` when a dropped list is present | Tests: `replay evidence totals and unobservable critical alerts` (2 cases). Probe: `observability_delayed.windowUnobservableCriticalAlerts = 8`, `observability_missing... = 7`. |

Intentional behavior changes:
- Notice caps now rank by severity with a stable id tie-break instead of keeping
  the newest/last ids.
- `truncatePromptToFloor` progressively reduces the retained payload and only
  returns `null` when even a single highest-severity `{id, enablingTool}` record
  cannot fit.
- Native tool-schema accounting reserves a bounded compact footprint (capped at
  a fraction of the window) rather than the full pretty-printed schema JSON.
- Dropped `*Total` fields are recorded whenever the bounded list is emitted.
