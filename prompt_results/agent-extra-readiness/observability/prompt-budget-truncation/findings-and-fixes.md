# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/extra-prompts/observability/12-prompt-budget-truncation-farmer.md`.

Method: `lat.md` design docs + current source trace + fixed-seed `--seed 1`
probes (`probes/*.seed1.ts`). Evidence classes are stated per finding.
Severity is ranked by impact on an agent's ability to act on
decision-critical content.

| ID | Severity | Finding |
|---|---|---|
| F1 | **High** | Model-derived windows collapse to the 4,000-char floor (tool schemas = 1,816,083 chars) |
| F2 | **High** | Floor deadline slice drops every upcoming deadline once ≥ 8 overdue rows exist |
| F3 | **Medium** | Prompt notice trim keeps the last 25 by id, undoing actionable-first selection |
| F4 | **Medium** | The final floor cut is missing from `window.trimmedSections`; `overflow` is false after a floor cut |
| F5 | **Medium** | `transcript.json` is consumed by report/timeline but never produced |
| F6 | **Medium** | Oversized read `criticalPreviewText` degrades to `"N item(s)"` counts; preview is char-sliced JSON |
| F7 | **Low** | Window evidence fields dropped before persistence (`promptWindowEvidence`) |
| F8 | **Low** | Default completion reserve is not applied to the prompt budget |
| F9 | **Low** | `boundToolResultData` throws on `undefined` property values (canonicalHash) |
| F10 | **Low** | `MockProvider` cannot drive a day loop (non-JSON text → `agent_failure`) |

---

## F1 (High) — Real model-derived windows collapse to the 4,000-char floor

**What happens.** `runProviderDay` charges the entire native tool-schema JSON
against the prompt budget whenever the model listing is non-degraded
(`src/farmbench/providers/session.ts#runProviderDay` lines 773-778):
`includeToolSchemaChars = discovered.source !== 'default' &&
!discovered.source.startsWith('fallback:')`, then
`toolSchemaChars = JSON.stringify(tools).length`. With 520 tools that value is
**1,816,083 chars** (`probe-06`). `buildDayPrompt` then computes
`maxPromptChars = max(0, maxObservationChars - toolSchemaChars - outputReserveChars)`
(`src/farmbench/providers/prompt.ts#buildDayPrompt` lines 706-709) → **0**, and
the only budget left is the 4,000-char floor. Every turn is floor-truncated to
~3,999 chars, even for a 128k-token model.

**Evidence.** `probe-06` (`contextSource: model-context:32768`,
`toolSchemaChars: 1816083`, `maxPromptChars: 0`, `promptChars: 3999`,
`truncated: true`); `probe-02` shows the discovered budget is 131,072 chars
before the subtraction. `probe-03` shows the raw observation is 97,880 chars.

**Impact.** The "discovered window" never reaches the agent and the prompt is
smaller than the degraded 12k fallback. Most of the observation body is lost,
and a busy day's critical JSON can exceed 4,000 chars and return `null`
(genuine `context_overflow`).

**Fix.** In `src/farmbench/providers/session.ts#runProviderDay`, do not charge
the full tool-schema JSON length to the text-prompt observation budget (or cap
the charge): either (a) only count schema chars when the adapter sends tools on
the wire and use a bounded estimate, (b) exclude `toolSchemaChars` from
`maxPromptChars` and reserve a fixed schema allowance, or (c) prune
`providerToolsForSession` schemas to a bounded size. Add a unit test pinning
`maxPromptChars > 0` for a `model-context:32768` adapter.

---

## F2 (High) — Upcoming deadlines are dropped when ≥ 8 overdue rows exist

**What happens.** `observation.deadlines` is sorted by `daysUntil` ascending
and overdue rows are clamped to `-7` (`src/farmbench/engine/observe-views.ts`
lines 7678-7715). `truncatePromptToFloor` retains
`observation.deadlines.slice(0, 8)` (`src/farmbench/providers/prompt.ts` lines
478-487). Once there are ≥ 8 overdue rows, the first 8 are all overdue and
every future deadline is gone from the final prompt. This begins on seed 1
around day 100 and holds through the rest of the season (`probe-05`, and the
day 100/200/240/260/280/300/330 sweep).

**Evidence.** `probe-05` day 260: 23 deadlines, 19 overdue; the only
approaching deadline `tax:estimated:0:270` (daysUntil 10, `enablingTool:
pay_estimated_tax`) has `inPrompt: false`; `lender:line:0` (15),
`insurance:rma:dec10_cutoff` (25) and `lender:covenant:0` (46) are also absent.
Only the first 8 overdue rows survive. Day 1 (7 deadlines) survives fully.

**Impact.** Decision-critical due dates vanish precisely when the farm is
loaded; the "nearest deadlines" guarantee is false once overdue debt exists.
`droppedDeadlineAlertIds` only covers alerts, so the dropped deadline rows are
not recorded anywhere.

**Fix.** In `src/farmbench/providers/prompt.ts#truncatePromptToFloor`, replace
`observation.deadlines.slice(0, 8)` with a priority sort:
`[...deadlines].sort((a, b) => (a.daysUntil < 0 ? 1 : 0) - (b.daysUntil < 0 ? 1 : 0) || a.daysUntil - b.daysUntil)` and then `.slice(0, 8)`; record the
dropped deadline ids in a new `droppedDeadlineIds` field. Add a regression test
with ≥ 8 overdue rows plus one future deadline.

---

## F3 (Medium) — Notice trim keeps the last 25 by id, undoing actionable-first

**What happens.** `buildObservation` caps notices at
`MAX_OBSERVED_NOTICES = 100` actionable-first (pond priority first) and then
sorts the kept list by id (`src/farmbench/engine/observe-views.ts` lines
7783-7797). The prompt trim step `notices` then does
`value.notices.slice(-25)` (`src/farmbench/providers/prompt.ts` lines 725-731),
which keeps the **highest ids**, not the actionable rows. The docs describe
this as "the newest 25" (`lat.md/providers.md#Prompt module`), which is
inaccurate because the engine sorted by id, not time.

**Evidence.** `probe-04` (day 260, 50 actionable `N-000…N-049` with code
`MACHINE_BREAKDOWN` + 50 passive `P-000…P-049`). Engine keeps all 100
(50 actionable + 50 passive); the prompt step's last 25 are `P-025…P-049`
(`actionableInLast25: 0`, `passiveInLast25: 25`), so every actionable notice
is dropped, and the floor cut then removes notices altogether
(`anyNoticeIdInPrompt: false`).

**Impact.** The engine's actionable-first notice selection is inverted by the
prompt layer; a busy day's lone actionable notice can disappear while passive
notes are retained.

**Fix.** In `src/farmbench/providers/prompt.ts#buildDayPrompt` trim step
`notices`, preserve actionable-first ordering (e.g. keep notices with
`enablingTool`, priority pond notices first, then newest remainder) rather than
`slice(-25)` on an id-sorted list. Also correct the doc wording.

---

## F4 (Medium) — Floor cut is not in `trimmedSections`; `overflow` is false after it

**What happens.** After the ordered `trimSteps` loop, if the prompt is still
over budget, `buildDayPrompt` calls `truncatePromptToFloor` and sets
`truncated = true` (`src/farmbench/providers/prompt.ts` lines 904-929), but it
never pushes a step name into `trimmedSections`. `overflow` is defined as
`estimatedChars > maxPromptChars && !truncated` (line 955), so a
successfully floor-cut prompt reports `overflow: false`.

**Evidence.** `probe-04`, `probe-05`, `probe-07`: `promptChars: 11999`,
`truncated: true`, `overflow: false`, and `trimmedSections` contains only the
section names (no `floor`). The prompt requirement that
`window.trimmedSections` report "exactly what was cut" fails for the largest
cut.

**Fix.** In `src/farmbench/providers/prompt.ts#buildDayPrompt`, push `'floor'`
(or `'char-floor'`) into `trimmedSections` when `cut !== null`, and add a
distinct `charsCut`/`floored` field or redefine `overflow` to mean "prompt
exceeded the window before trimming". Surface the new field in
`promptWindowEvidence`.

---

## F5 (Medium) — `transcript.json` is consumed but never produced

**What happens.** `src/farmbench/cli/commands/report.ts:25` and
`src/farmbench/cli/commands/timeline.ts:47` read `${dir}/transcript.json`;
`timeline` falls back to `store.listTranscriptEntries(runId)` when the file is
absent (`transcriptSource: 'store'`). No code writes the file.

**Evidence.** Source search across `src/`/`scripts/` for transcript writers
returns none; `probe-07` had to synthesize
`probes/probe-07-transcript.seed1.json` in `TranscriptTimelineEntry[]` shape
from `result.transcript`.

**Impact.** The artifact the prompt asks the farmer to "capture" is not part of
a run; reports cannot rely on it and `timeline` silently labels the source
`store`.

**Fix.** Either (a) write `transcript.json` beside the run at finalization
(`src/farmbench/persistence/run-store.ts` / `cli/commands/run.ts
persistScoredRun`) from the persisted transcript entries, or (b) update the
docs (`lat.md/cli-commands.md`) and any UI copy to state that the store is the
only transcript source and remove the file-first read.

---

## F6 (Medium) — Oversized read critical preview degrades to counts / char-sliced JSON

**What happens.** `decisionCriticalPreview` extracts at most 8 wake-worthy
alerts and 8 deadlines; `criticalPreviewText` caps the slice at
`MAX_CRITICAL_RESULT_PREVIEW_CHARS = 1,200` by replacing arrays with
`"N item(s)"` when the JSON exceeds the cap, and `boundToolResultData` appends
`text.slice(0, MAX_TOOL_RESULT_PREVIEW_CHARS - criticalText.length)` — a raw
char slice of the JSON (`src/farmbench/runner/dispatcher-transcript.ts` lines
458-577).

**Evidence.** `probe-08` `hugeCriticalSlice`:
`CRITICAL: {"truncated":true,"alerts":"2 item(s)","deadlines":"8 item(s)",
"deadlinesDropped":"number","droppedDeadlineIds":"2 item(s)"}` — the alert and
deadline ids are gone. `probe-08` also shows the appended raw preview is not
valid JSON (`criticalJsonParseable` is checked only on the CRITICAL line).

**Impact.** Only triggers above the 512 KiB cap (rare today; day-1 observation
~98 KB), but if it does the agent loses the only id-bearing preview.

**Fix.** In `src/farmbench/runner/dispatcher-transcript.ts#criticalPreviewText`,
keep ids/messages for the top alert and deadline in the summary (e.g.
`"alerts":[{"id":"…","severity":"high"}]`), and make the appended raw preview a
truncated-flag rather than a mid-JSON slice.

---

## F7 (Low) — Window evidence fields dropped before persistence

**What happens.** `buildDayPrompt` returns `unobservableCriticalAlerts`,
`droppedCriticalAlertIdsTotal`, `droppedDeadlineAlertIdsTotal`,
`droppedCriticalEnablingToolsTotal` and `promptContentHash` on `PromptWindow`
(`src/farmbench/providers/prompt.ts` lines 59-101). `promptWindowEvidence` in
`src/farmbench/providers/session.ts` (lines 533-566) forwards only a subset, so
these fields are lost from persisted provider turns; `promptBudgetView` also
does not read them.

**Evidence.** `rg` shows the fields are referenced only in `prompt.ts`
(definition and construction). No consumer reads them.

**Fix.** Extend `promptWindowEvidence` and the dashboard `turnView`/`PromptBudgetTurnView`
to carry the totals and `unobservableCriticalAlerts`, or remove the unused
fields from `PromptWindow` if the store is not the intended consumer.

---

## F8 (Low) — Default completion reserve is not applied to the prompt budget

**What happens.** `runProviderDay` computes `outputTokenReserve` for the
conversation budget (default 512 tokens → 2,048 chars; `session.ts` 624-632)
but passes `outputTokenReserve` to `buildDayPrompt` only when
`options.maxTokens !== undefined` (`session.ts` line 809). The prompt window's
`maxPromptChars` therefore does not reserve reply space by default.

**Evidence.** `probe-02` observed `maxPromptChars: 12000`, no
`outputReserveChars`; `probe-07` same. The docs claim the window is sized with
the reply reserve.

**Fix.** Always pass `outputTokenReserve` in the `buildDayPrompt` options (use
the computed default when `options.maxTokens` is absent), and align
`conversationBudget` with the same value.

---

## F9 (Low) — `boundToolResultData` throws on `undefined` property values

**What happens.** For an oversized result that serializes cleanly but contains
an `undefined` property value, `boundToolResultData` calls
`canonicalHash(data)` (`src/farmbench/runner/dispatcher-transcript.ts` line
570), which throws `TypeError: Canonical JSON does not allow values of type
undefined` (`src/farmbench/core/canonical.ts:152`). Observed while running
`probe-08` before the probe dropped undefined keys.

**Fix.** Hash the already-serialized `text` (e.g.
`canonicalHash(JSON.parse(text))`) or be defensive about `undefined`, and
classify the failure as a harness fault instead of letting it propagate.

---

## F10 (Low) — `MockProvider` cannot drive a day loop

**What happens.** `MockProvider.invoke` returns
``text: `mock response to: ${request.prompt.slice(0, 40)}` ``
(`src/farmbench/providers/mock.ts`), which is not a fenced JSON call envelope.
`runProviderDay` classifies it `agent_failure` / `no_action_response` with
`errorCode: "response is not valid JSON"`.

**Evidence.** `probe-10` (`outcome: agent_failure`, `failureClass:
no_action_response`).

**Fix.** Either return a valid deterministic envelope such as
`{"calls":[]}` (keeping the echo in a separate field) or document that
`MockProvider` is only for adapter-level tests, not day-loop cross-checks.

