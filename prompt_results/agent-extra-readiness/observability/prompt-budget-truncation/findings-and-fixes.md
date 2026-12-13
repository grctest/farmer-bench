# Findings and fixes - prompt-budget-truncation farmer

Evidence class for every finding: **source-verified** (file/symbol plus live
caller chain). No scripted run or dispatcher probe was executed in this batch.

---

## PB-01 - Medium - Notice trimming keeps the last 25 by id, undoing actionable-first selection

- Location: `src/farmbench/providers/prompt.ts:695-701` (notices trim step);
  `src/farmbench/engine/observe-views.ts:4540-4576` (notice cap).
- Live caller chain: `runProviderDay` -> `buildDayPrompt`
  (`src/farmbench/providers/session.ts:616-639`).
- Why: the observation cap deliberately keeps actionable notices (those with
  an `enablingTool`) first, then passive ones, and finally sorts the kept slice
  by id (`observe-views.ts:4546-4576`). The prompt trim then takes the **last 25
  by id** (`slice(-25)`), which is an arbitrary id-order subset: it can discard
  actionable notices and keep passive ones. Dropped notice ids are not recorded
  in the window.
- Exact fix: trim by decision value - keep notices with `enablingTool` first,
  then deadline-bearing ones, then newest - and publish the dropped notice ids
  in the window alongside `alertsDropped`.
- Regressions: positive - a busy day keeps every actionable notice within the
  25-item trim; negative - a day with <= 25 notices is unchanged.

## PB-02 - Medium - Final floor truncation is not reported in `window.trimmedSections`

- Location: `src/farmbench/providers/prompt.ts` - floor attempt
  (`:874-897`), `truncated` flag (`:932`), `trimmedSections` window field
  (`:66,935`).
- Live caller chain: `runProviderDay` (`session.ts:616-639`).
- Why: when the ordered trim steps cannot reach the budget, `truncatePromptToFloor`
  cuts the prompt at the character level and appends the marker plus critical
  payload. The window reports `truncated: true` but `trimmedSections` lists only
  the named steps applied before the cut, so it does not report exactly what was
  cut as the contract requires.
- Exact fix: push a `floor-truncation` entry (with retained/dropped alert and
  deadline ids) when the cut runs.
- Regressions: positive - the window distinguishes a step-based reduction from a
  hard cut; negative - prompts that fit unchanged produce no entry.

## PB-03 - Medium - `transcript.json` is consumed by report/timeline but never produced

- Location: readers `src/farmbench/cli/commands/report.ts:25` and
  `src/farmbench/cli/commands/timeline.ts:47-60`; no writer in `src/`.
- Why: the prompt's stage-8 evidence artifact (per-run `transcript.json`) does
  not exist in the runner. The timeline falls back to the store transcript
  (`timeline.ts:36,66-86`), which is the real source. A repo-wide search finds
  only the two readers.
- Exact fix: either have the runner/persistence write `transcript.json` beside
  the run (from the same entries the store keeps), or update the tooling and
  documentation to treat the store transcript as the only artifact.
- Regressions: positive - `timeline`/`report` read a real file or a documented
  store source; negative - the store fallback keeps working.

## PB-04 - Low - Critical tool-result preview is char-sliced and can cut retained deadlines

- Location: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`
  (`:253-288`; critical text slice `:269-287`);
  `src/farmbench/runner/limits.ts:25,28`
  (`MAX_TOOL_RESULT_PREVIEW_CHARS = 2_000`,
  `MAX_CRITICAL_RESULT_PREVIEW_CHARS = 1_200`).
- Live caller chain: `invokeToolInternal` -> `boundToolResultData`
  (`src/farmbench/runner/dispatcher.ts:979`).
- Why: the critical preview JSON (8 alerts + 8 deadlines + dropped ids + herd
  care + cash flow) can exceed 1,200 chars; it is then sliced by characters,
  which can cut mid-JSON and drop the tail (typically the deadlines).
- Exact fix: assemble the critical payload to a structural budget (drop fields
  or records until it fits) instead of slicing the serialized string.
- Regressions: positive - the preview always parses and keeps the first deadline
  and critical alert; negative - small payloads are unchanged.

## PB-05 - Low - The deadline preservation caps at 8 and the forced-window deadline is appended unsorted

- Location: `src/farmbench/engine/observe.ts:3591-3611`
  (`publishedDeadlines = [...deadlines, ...forcedDeadline]`);
  `src/farmbench/engine/observe-views.ts:4496-4498` (sorted nearest-first);
  `src/farmbench/providers/prompt.ts:461-468` (`slice(0, 8)` in the floor),
  `:702-740` (8 alert extras).
- Why: `forcedWindowDeadline` is due today (`daysUntil` 0,
  `src/farmbench/engine/scoring.ts:1859-1899`) but is appended after the sorted
  list. With 8+ ordinary deadlines it falls outside the floor's `slice(0, 8)`,
  so the most urgent due date can be the one cut. The alert deadline floor has
  the same 8-item cap.
- Exact fix: sort `publishedDeadlines` after concatenation (or prepend the
  forced deadline), and raise or rank the floor by urgency.
- Regressions: positive - the forced deadline is always in the floor payload;
  negative - a day with one deadline is unchanged.

## PB-06 - Info - Enabling-tool survival is stronger than it looks

- Location: `src/farmbench/providers/prompt.ts:326-373` (`visibleToolNames`),
  `:639-643` (called with `observationForPrompt` inside `render`).
- Why: the text tool line is computed from the untrimmed ranked observation, so
  trimming alerts or notices cannot remove their enabling tools from it. The
  "enabling tool dropped" suspicion is disproven for the text line.
- Fix: none.

## PB-07 - Info - A degraded 12k window is not silent

- Location: `src/farmbench/providers/session.ts:276-350` (discovery),
  `:117-143,576` (`contextSource`, `contextDegraded`, `contextError`),
  `:671-674` (transcript entry fields).
- Why: the 12k fallback sets `degraded: true` with a source and error, and both
  the day result and the transcript record it. The prompt window record itself
  does not carry the source, but the evidence does.
- Fix: none (optionally add `contextSource` to `PromptWindow` for report parity).
