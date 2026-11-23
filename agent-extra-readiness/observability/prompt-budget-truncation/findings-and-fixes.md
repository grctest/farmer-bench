# Findings and fixes — prompt-budget truncation

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/provider probe that produced the observed result. Probe setup and full outputs are summarized in [README.md](README.md); the captured overflow artifact is `/tmp/opencode/probe-observability-12/transcript.json`.

---

## F1 — Critical: alert trimming drops the highest-severity alerts while keeping low-priority noise

**File/symbol:** `src/farmbench/providers/prompt.ts#buildDayPrompt` trim step `alerts` (lines 321–326) applies `value.alerts.slice(-25)`. `src/farmbench/engine/observe.ts#allAlerts:936-973` sorts alerts by `alertPriority` ascending, and `#alertPriority:2182-2187` maps `high→0, medium→1, low→2, none→3`. High-severity alerts are therefore at the *front*, and `slice(-25)` keeps the *tail* (low/no-severity).

**Live-caller chain:** `src/farmbench/engine/observe.ts#buildObservation:667` builds `alerts` (1338) ← `cachedObservation` (`observe.ts#cachedObservation:89`) ← `src/farmbench/providers/prompt.ts#buildDayPrompt:216-233` ← `src/farmbench/providers/session.ts#runProviderDay:493-515` ← `season/orchestration.ts#orchestrateSeason` / any provider day. The trim loop is `prompt.ts:381-388`; `window.trimmedSections` at 403.

**`--seed 1` probe:** day-340 state with 31 alerts, one `high` at index 0 whose marker appears only in the alert (not in day events or yesterday). Budget 14,500 → `overflow:false`, `trimmedSections:['alerts','events']`, `highAlertInPrompt:false`, `lowAlertInPrompt:true`. Control budget 16,000 (no trim) → `highAlertInPrompt:true`. A 40-alert busy day dropped the high alert at every budget 3,000–12,000. Source inconsistency: a `high` `cash_flow:payable_wall` alert is appended after the sorted list (`observe.ts:1338`), sits at index 30, and **survives** `slice(-25)` — survival depends on producing subsystem, not severity.

**Impact:** the exact decision-critical alerts the lens protects (machine breakdown, proposed work order, cash shortfall, event alerts) are the ones silently removed when a busy day needs trimming. `trimmedSections:['alerts']` does not reveal the severity loss.

**Fix:** (1) keep every `high`/`medium` alert and fill remaining slots with the newest others, or sort alert priority descending so `slice(-25)` keeps the important ones; (2) add `droppedAlertIds`/`droppedSeverities` to `PromptWindow` and surface it in `ProviderDayResult`; (3) add a regression test that a `high` alert survives an alerts trim over >25 alerts, covering both event-sourced and cash-flow-sourced high alerts.

---

## F2 — Critical: a busy day overflows the discovered window and the agent never receives the day

**File/symbol:** `src/farmbench/providers/session.ts#runProviderDay:520-566` — on `window.overflow` it records a `CONTEXT_OVERFLOW` transcript entry and returns `result('context_overflow', ...)` before `adapter.invoke` (line 632). Trim steps at `src/farmbench/providers/prompt.ts#buildDayPrompt:312-379` never include `deadlines`, `fields`, `workOrders` or `readiness`; notices/alerts/postings/events have fixed 25-item caps.

**Live-caller chain:** `discoverObservationChars` (`session.ts#discoverObservationChars:229-281`) → `runProviderDay:324-333` → `buildDayPrompt:493-515` → overflow return at 565 ← `season/attempt.ts#executeAttempt` / `season/orchestration.ts#orchestrateSeason`; outcome preserved by `season/attempt.ts#seasonFailureClass` (`lat.md/scoring.md#Failure attribution`).

**`--seed 1` probe:** day-340 state with 60 long notices + 40 alerts → after every trim (`trimmedSections:[notices,alerts,events,yesterday]`) `estimatedChars` stayed 25,346; budgets 12,000/9,000/7,000/5,000/3,000 all reported `overflow:true`, with all four deadlines present in the assembled text but never delivered. Direct `runProviderDay(..., {maxObservationChars:10})` → `outcome:'context_overflow'`, `requestCount:0`, adapter `invocations:0`, one transcript entry `errorCode:'CONTEXT_OVERFLOW'`, `channel:'none'`, `promptChars:10400`. A realistic no-op seed-1 day 340 is only 9,176 chars and does not overflow (control), so the failure is specific to genuinely busy days.

**Impact:** the promised "decision-complete prompt window" fails at the moment it matters most: the agent gets no prompt, no deadline, no enabling tool and no chance to act, recorded only as a distinct failure class.

**Fix:** (1) add a protected decision-critical slice (deadlines, high alerts, enabling-tool names, protocol lines) that is never trimmed; (2) if that slice alone exceeds budget, return an explicit diagnostic carrying it rather than a blank overflow entry; (3) escalate trims (drop whole `activity`/`fields` sections, shrink caps toward zero) before declaring overflow; (4) log per-field sizes in the overflow transcript entry.

---

## F3 — High: oversized `get_observation` reads become a 2000-char preview that omits all deadlines

**File/symbol:** `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData:137-153` returns `{truncated:true, bytes, limit, digest, preview: text.slice(0, Math.min(2000, MAX_TOOL_RESULT_BYTES))}` for payloads over `MAX_TOOL_RESULT_BYTES = 524,288` (`limits.ts:22`). `src/farmbench/engine/observe.ts#buildObservation:1337-1345` places `notices`, `fields`, `alerts`(1338), `deadlines`(1339), `yesterday`(1340), `activity`(1341) in that order, so decision-critical fields are at the end.

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts#invokeTool:851-853`: `invokeToolCore(...) → observationWithSessionContext(...) → boundToolResultData(projected)`; reached by any provider text/native call to `get_observation` via `session.ts#runProviderDay:819-822`.

**`--seed 1` probe:** day-340 observation with 100 × ~7,000-char notices → `observationBytes:729,761`, `truncated:true`, `previewChars:2000`; `"deadlines"` appears at JSON index 728,922 and first deadline id `insurance:rma:dec10_cutoff` is not in the preview (`previewHasDeadlinesField:false`, `previewHasFirstDeadline:false`, `hasDigest:true`).

**Impact:** an agent whose observation is large enough to be bounded receives a digest whose preview hides every deadline and alert; the digest has a `digest` hash but no decision-critical content.

**Fix:** build the preview from a decision-critical projection (deadlines + high alerts + enabling tools + payable wall) and include a `deadlines` array in the truncated payload; cap non-critical notice/posting message lengths in `buildObservation` so a normal observation cannot exceed 512KB; add a test that a truncated observation still exposes its deadlines.

---

## F4 — Medium: text `Available tools:` line shows 200 of 406 tools and dropping is unrelated to deadlines

**File/symbol:** `src/farmbench/providers/prompt.ts#visibleToolNames:166-177` with `MAX_PROMPT_TOOL_NAMES = 200` (line 144), embedded in the scaffold at line 282. Priority comes only from `EXPANSION_TOOL_NAMES` (146–163) and `visibleProfitOpportunities(...)`; `alerts[].requires`, `deadlines[].enablingTool` and `notices[].enablingTool` are not consulted.

**Live-caller chain:** `prompt.ts#visibleToolNames:166` ← `buildDayPrompt:282` ← `runProviderDay:493` ← provider day. Native fallback: `providerToolsForSession:470-489` carries all schemas, so the loss is text-surface only.

**`--seed 1` probe:** `availableToolCount:406`, `visibleToolLineCount:200`. Deadline enabling tools `report_crop_loss`(66), `pay_estimated_tax`(64), `file_tax_return`(70), `get_upcoming_obligations`(86) are all present (control); but enabling tools `refuel`(211), `get_power_status`(232), `file_labour_compliance`(297) are real, registered and **absent** from the text line (`textLine` all `false`). Those are named by `power:outage_end`, `fuel:generator` and `labour_filing:*` deadlines (`observe.ts#namedDeadlines:1840-1909`).

**Impact:** a text-only caller cannot discover the enabling tools for power-outage, generator-refuel or labour-filing deadlines even though the deadline is in the body; native-schema callers are unaffected.

**Fix:** pass the current `Observation` into `visibleToolNames` and add all deadline/alert/notice enabling tool names to the priority set before slicing; when no native schemas are sent, emit all available names or a separate uncapped `Enabling tools:` line; add the seed-1 `refuel`/`get_power_status`/`file_labour_compliance` case as a regression baseline.

---

## F5 — Medium: deadline survival is incidental and unrecorded, not a guaranteed contract

**File/symbol:** `src/farmbench/providers/prompt.ts#buildDayPrompt:312-379` — no trim step touches `deadlines`, but `PromptWindow` (45–60) has no field declaring decision-critical content was kept. `src/farmbench/engine/observe.ts#deadlines:989-1002` unconditionally injects `insurance:rma:dec10_cutoff` with `enablingTool:'report_crop_loss'` even on a policy-free farm.

**Live-caller chain:** same as F1 for assembly; delivery blocked by F2 on overflow.

**`--seed 1` probe:** all four day-340 deadline ids (`insurance:rma:dec10_cutoff`, `tax:estimated:0:360`, `tax:annual:0`, `lease_rent:…`) were present in the final prompt text at every budget 3,000–12,000 despite other sections being cut — trimming is currently lossless for deadlines. But `window.trimmedSections` never reports a deadline entry, and on overflow (F2) the assembled text is discarded.

**Impact:** the guarantee "deadlines survive trimming" holds by omission rather than by design; a future trim step or overflow path can break it without any test or report signal.

**Fix:** add a `decisionCritical` field to `PromptWindow` (kept deadline ids/enabling tools) and assert it is non-empty after every trim configuration; make the Dec-10 cutoff conditional on an active crop policy; render a short `Deadlines:` scaffold line outside the trimmed body.

---

## F6 — Low: oldest transcript entries are spliced, potentially removing enabling-tool evidence

**File/symbol:** `src/farmbench/runner/limits.ts#MAX_TRANSCRIPT_ENTRIES:19` (5,000) and `src/farmbench/runner/dispatcher-transcript.ts#recordTranscriptEntry:72-86` (`session.transcript.splice(0, len - MAX_TRANSCRIPT_ENTRIES)` when `session.persistence === undefined`).

**Live-caller chain:** `dispatcher.ts#invokeTool:860-865` → `recordTranscriptEntry`; persisted runs skip this splice and rely on `session-commit.ts#commitSessionPhase` slicing instead (`lat.md/runner-internals.md#Concurrency and commit helpers`, 49–53).

**`--seed 1` probe:** 5,001 recorded entries → 5,000 retained, `firstToolCall:'E-1'`, `lastToolCall:'E-5000'`, `E-0` evicted.

**Impact:** a single early `activate_work_order`/`repair_machine` call can disappear from in-memory evidence in a long session. Low because the cap is large and deadlines/tools are re-derived each round.

**Fix:** keep a separate bounded ring of enabling-tool calls that is never spliced, or persist from the first entry; document the retention boundary in `lat.md/runner-internals.md#Turn transcripts`.

---

## F7 — Low: model-derived and caller-supplied windows are not floored or agent-observable

**File/symbol:** `src/farmbench/providers/session.ts#discoverObservationChars:229-281` accepts any positive `match.contextTokens` as authoritative (`source:'model-context:N'`, `degraded:false`) and forwards `options.contextWindow` verbatim at lines 324–333. No observation/tool exposes the discovered budget to the agent.

**Live-caller chain:** `runProviderDay:324-333` → `buildDayPrompt:493` ← season attempt; day result carries `contextSource`/`contextDegraded`/`contextError` (441–470) but the observation does not.

**`--seed 1` probe:** a listed 2000-token model → 8,000 chars (`model-context:2000`, not degraded), below the 12,000 default; a throwing `listModels` → 12,000 chars with `source:'fallback:list-error'`, `degraded:true`. The degraded path is honest and observable in the report (contrary to the suspected "silent shrink" seam), but a tiny *successful* listing is not flagged.

**Impact:** an implausibly small advertised context silently shrinks the window with no degraded flag, and the agent cannot see its own budget to adapt.

**Fix:** reject implausibly small `contextTokens` into `fallback:list-error` with a recorded reason; validate caller-supplied `contextWindow` against the same floor; project `maxChars`/`source`/`degraded` into `buildObservation` or a read-only `get_prompt_window` tool.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Alert trim keeps `slice(-25)` of a high→low sorted list; highest-severity alerts are dropped while low ones survive |
| F2 | Critical | Busy day overflows even after all trims (25,346 > 12,000); session aborts with `CONTEXT_OVERFLOW`, zero provider calls |
| F3 | High | `boundToolResultData` 2000-char preview omits the entire `deadlines` field on reads >512KB |
| F4 | Medium | Text tool line shows 200/406 tools with no deadline-aware priority; `refuel`/`get_power_status`/`file_labour_compliance` absent |
| F5 | Medium | Deadlines survive trimming only incidentally; no `decisionCritical` window field or assertion |
| F6 | Low | `MAX_TRANSCRIPT_ENTRIES` splice evicts oldest entries when no persistence |
| F7 | Low | Model-derived/caller-supplied window not floored; budget not agent-observable |
