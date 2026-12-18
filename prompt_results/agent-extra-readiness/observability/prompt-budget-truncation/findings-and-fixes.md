# Findings and fixes - prompt-budget truncation

Lens: the final prompt-window trimming preserves decision-critical alerts, deadlines and
enabling tools, is live, observable and lossless. Evidence is static (source, committed
artifacts); no test, benchmark or season simulation was run, per the runner brief.

Verdict: **READY-WITH-GAPS**. The window is discovered, the trim order is explicit, the
alert deadline floor works, and the floor cut keeps the nearest alerts and deadlines. The
notice slice, the floor payload, reduced-observability accounting and the post-run evidence
chain do not meet the documented guarantees.

| Id | Severity | One-line |
|---|---|---|
| PBT-01 | High | Prompt notice slice is the lexicographic tail, not newest/actionable; dropped notices unrecorded |
| PBT-02 | High | Floor cut preserves only alerts/deadlines; notices, work orders, herd care, cash flow cut unrecorded |
| PBT-04 | High | `unobservableCriticalAlerts` is filled but never recorded (dead evidence field) |
| PBT-05 | High | `transcript.json` is read by report/timeline but never written; prompt text is never stored |
| PBT-10 | High | Native tool-schema characters not counted on the default path and never checked against context |
| PBT-03 | Medium | Floor critical payload is unbounded; can force `CONTEXT_OVERFLOW` with zero provider calls |
| PBT-06 | Medium | 5,000 provider-turn retention prunes most of a season's prompt-window evidence |
| PBT-07 | Medium | Conversation tool results cut at 2,000 chars for all results; full results never persisted |
| PBT-08 | Medium | `decisionCriticalPreview` omits notices and its 1,200-char cap can corrupt the critical JSON |
| PBT-09 | Medium | 200-name text tool cap hides 300+ registered tools; text-only agents cannot discover them |
| PBT-11 | Medium | Deterministic adapters advertise contextTokens 0 (degraded 12k); shipped script is a no-op |
| PBT-12 | Medium | Deadline losses past 8 rows / 8 ids are unrecorded; no floor-cut or observability record |
| PBT-13 | Medium | Trimmed/delayed observation keeps the untrimmed `noticeCount` |
| PBT-14 | Low | Floor cut can leave the prompt over `maxPromptChars` while `overflow` is false; effective budget unrecorded |
| PBT-15 | Low | `ProviderDayResult.contextFloorChars` produced, never read or manifested |
| PBT-16 | Low | Published options/helpers with no provider-session caller |
| PBT-17 | Low | Trim literals are unnamed and already drifted from the docs |
| PBT-18 | Low | Multi-day sleep wakes on zone/pen/withdrawal only, never on a deadline |

---

## PBT-01 - High - Notice slice drops actionable notices by id order

**Symptom.** The first trim step keeps `value.notices.slice(-25)` after notices were
sorted by id. A busy day with more than 25 notices can lose an actionable notice (one with
`enablingTool`) while keeping passive ones, and nothing records which notices were lost.

**Evidence.**
- `src/farmbench/providers/prompt.ts#buildDayPrompt`, trim step `notices`, prompt.ts:702-708.
- `src/farmbench/engine/observe-views.ts#buildObservationContext` notices assembly:
  engine cap `MAX_OBSERVED_NOTICES` = 100 actionable-first (observe-views.ts:30,
  5200-5234) then `.sort(byId)` at observe-views.ts:5233.
- `src/farmbench/engine/observe-alerts.ts#byId` uses `compareCodeUnits` (observe-alerts.ts:4722-4727);
  notice ids are event keys (`src/farmbench/core/ids.ts#stableNoticeId`), not timestamps.
- Docs claim the opposite: `lat.md/providers.md#Agent observability` ("the prompt-side cap
  keeps the newest 25"), `lat.md/finance.md#Idempotent settlement and observation parity`.
- Live caller chain: `src/farmbench/season/attempt.ts#executeAttempt` →
  `src/farmbench/providers/session.ts#runProviderDay` (session.ts:783) →
  `#buildDayPrompt`.

**Impact.** Decision-critical notice text, its date and its enabling tool context can
disappear before any other section is trimmed. The tool name may still appear in the text
tool line (`#visibleToolNames` reads the untrimmed list, prompt.ts:347-349), so the agent
sees a tool without the reason to call it. The window records no `droppedNoticeIds`.

**Fix.** Rank notices like the engine does - `enablingTool !== undefined` first, then
deadline/severity, then newest `(yearIndex, day, id)` - and keep 25. Add
`noticesDropped`/`droppedNoticeIds` to `PromptWindow` and `promptWindowEvidence`, and
recompute `noticeCount` in the trimmed view (see PBT-13).

## PBT-02 - High - Floor cut preserves only alerts and deadlines

**Symptom.** When the ordered trims cannot fit the prompt, `truncatePromptToFloor` keeps a
character prefix of the prompt plus a JSON payload of critical alerts, dropped critical
alerts, enabling tools, deadlines and nearest dropped deadlines. Notices, work orders,
herd-care rows, cash flow, storage and the rest of the observation are cut at an arbitrary
character with no record of what was lost.

**Evidence.**
- `src/farmbench/providers/prompt.ts#truncatePromptToFloor`, payload construction
  prompt.ts:378-484 (alerts 441-460, tools 419-428, deadlines 464-471).
- Call site: `#buildDayPrompt`, prompt.ts:882-905; `minPromptChars` always supplied by
  `#runProviderDay` (`floorChars`, session.ts:608-612, 801).
- No trim step touches `fields`, `herds`, `workOrders`, `readiness`, `cashFlow`, `storage`
  (prompt.ts:701-872), so the floor cut is the routine end state on a busy day.
- `MAX_OBSERVED_NOTICES` = 100 (observe-views.ts:30); each notice carries id, code,
  message, day/year/phase and a date object (observe-views.ts:5184-5199), so the notice cap
  alone can exceed the 12k default.
- Docs claim the pipeline "preserves severity, enabling tools and critical fields under
  truncation" (`lat.md/providers.md#Agent observability`).

**Impact.** A late-season agent can lose every notice (including `MACHINE_BREAKDOWN`,
`FUEL_RESERVE_LOW`, `SALE_REQUIRES_LIEN_RELEASE`), every paused/overdue work order and the
cash-flow wall, while the window reports only `truncated: true` and `trimmedSections`.

**Fix.** Add bounded entries to the critical payload: up to 8 notices with
`{id, code, message, enablingTool, date}`, active/paused work orders with
`{id, operation, status, pausedReason, enablingTool}`, herd-care due rows and `cashFlow`.
Cap the whole payload by characters and record the retained/dropped counts per category on
`PromptWindow`.

## PBT-03 - Medium - Unbounded critical payload can force a false context overflow

**Symptom.** `truncatePromptToFloor` returns `null` when the critical JSON plus marker does
not fit the budget. The critical JSON has count caps but no character cap, and critical
alerts carry `data` and `requires` verbatim. A big alert payload can therefore turn a
trimmable day into `CONTEXT_OVERFLOW` with no provider call.

**Evidence.**
- `src/farmbench/providers/prompt.ts#truncatePromptToFloor`: `droppedCritical` copies
  `data`/`requires` (prompt.ts:388-403); `critical` includes them (prompt.ts:441-460);
  viability test `budget <= critical.length + TRUNCATION_MARKER.length + 3` returns `null`
  (prompt.ts:480-481).
- `#runProviderDay` turns that into `result('context_overflow', ...)` (session.ts:822-868).
- Doc comment claims `null` is only for "a genuine context overflow" (prompt.ts:373-377).

**Impact.** A day that could have been trimmed to a usable prompt instead ends the attempt
as a context failure.

**Fix.** Bound each retained record (message to ~200 chars, `data` only when it fits under a
per-record cap), cap the total critical JSON at a share of the budget (e.g. 60%), and degrade
in a fixed order - warnings, nearest deadlines, critical details - before returning `null`.

## PBT-04 - High - `unobservableCriticalAlerts` is dead evidence

**Symptom.** `buildDayPrompt` computes critical alerts removed by reduced observability and
puts them on `PromptWindow`. `promptWindowEvidence` never copies them, and `TranscriptEntry`
has no field for them, so they vanish when `runProviderDay` discards the window.

**Evidence.**
- Producer: `src/farmbench/providers/prompt.ts#buildDayPrompt`, prompt.ts:545-561, spread at
  prompt.ts:937-939.
- Consumer gap: `src/farmbench/providers/session.ts#promptWindowEvidence`, session.ts:524-557;
  `TranscriptEntry`, session.ts:89-150.
- `rg unobservableCriticalAlerts src` returns only prompt.ts.
- Live trigger: `--observability delayed|missing` on `farmbench season`
  (`src/farmbench/season/cli.ts`:104, 769) → `src/farmbench/runner/observability.ts#applyObservability`
  filters alerts at `delayed` (observability.ts:226-230) and drops
  notices/fields/herds/work orders at `missing` (observability.ts:242-274).
- Docs claim "Each is recorded with `presentInPrompt: false`" (prompt.ts:81-85).

**Impact.** Under a fidelity level the benchmark explicitly supports, a critical alert (at
`delayed`) or notices and work orders (at `missing`) can be removed and the run evidence
cannot show it. The dashboard prompt-budget view cannot show it either
(`src/_elysia/app/src/prompt-budget.ts#turnView`).

**Fix.** Add `unobservableCriticalAlerts` to `TranscriptEntry`, `promptWindowEvidence`,
`PromptBudgetTurnView` and the attempt manifest; extend the same accounting to dropped
notices, work orders and deadlines (PBT-12).

## PBT-05 - High - `transcript.json` is consumed but never produced

**Symptom.** `report` attaches a `transcriptPath` and `timeline` tries to read it, but no run
path writes the file. `exportTranscript` has no caller. The prompt text itself is never
stored anywhere.

**Evidence.**
- Reads: `src/farmbench/cli/commands/report.ts#runReport`, report.ts:25;
  `src/farmbench/cli/commands/timeline.ts#runTimeline`, timeline.ts:43-70.
- Writer with no caller: `src/farmbench/runner/narrative.ts#exportTranscript`,
  narrative.ts:121 (`rg exportTranscript src` returns only the definition).
- `src/farmbench/cli/commands/run.ts#persistScoredRun` writes store/manifest/archive only
  (`lat.md/persistence.md#Manifests and archives`).
- The archived `run.sqlite` keeps provider turns, whose payload is the `TranscriptEntry`
  plus a bounded tool-arg preview - not the prompt or observation
  (`src/farmbench/providers/session.ts#recordProviderTurn`, session.ts:480-522).

**Impact.** The stage-8 evidence artifact does not exist; an auditor cannot see what the
agent was shown on the busy day, only fingerprints and window counters.

**Fix.** Call `exportTranscript` from `persistScoredRun`/`finishManagedRun` (and the human
session finalizer) before archive creation, or remove the reads and publish the store path.
Store at least `promptContentHash` (available via `PromptBuildOptions.promptContentHash`,
prompt.ts:123-124) per turn so a replay can be verified.

## PBT-06 - Medium - Provider-turn retention prunes the season's window evidence

**Symptom.** Prompt-window evidence lives only in `provider_turn` rows, which are capped at
5,000 per run with oldest-first pruning. A full 365-day season exceeds that, so the archive
keeps only the tail.

**Evidence.**
- `src/farmbench/persistence/run-store.ts#PROVIDER_TURN_RETENTION` = 5,000
  (run-store.ts:114); pruning on insert (run-store.ts:672-733).
- Writer: `#recordProviderTurn` batching in `src/farmbench/providers/session.ts`
  (session.ts:480-522, 650-668).
- No other durable copy: `src/farmbench/season/attempt.ts#executeAttempt` aggregates
  `result.transcript` into counters only (attempt.ts:598-620).
- `lat.md/persistence.md#Run store` and `lat.md/design-decisions.md#Resource discipline`
  document the cap.

**Impact.** Early-season prompt decisions are unauditable after the run. The busy
late-season day survives (it is recent), but the comparison across the season does not.

**Fix.** Archive a compact prompt-evidence JSONL per attempt (window fields only, no full
prompt) or raise/scope retention for scored seasons; include the window evidence in the
attempt manifest instead of only in the prunable table.

## PBT-07 - Medium - Conversation tool results cut at 2,000 chars for every result

**Symptom.** `toolResultContent` serialises the envelope and then slices it to
`MAX_TOOL_RESULT_PREVIEW_CHARS` (2,000) for every result, not only for bounded ones. Fields
late in `data` are lost, and older rounds are then collapsed to 240 chars and folded into
summaries. Tool results are never persisted, so the loss is permanent.

**Evidence.**
- `src/farmbench/providers/conversation.ts#toolResultContent`, conversation.ts:122-145
  (cut at 142-144); `src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_PREVIEW_CHARS` = 2,000
  (limits.ts:23).
- `#trimConversation`, conversation.ts:238-304 (tool collapse at 246-255, round folding at
  256-283).
- Callers: `appendBatchResults` (conversation.ts:148-179) from
  `src/farmbench/providers/session.ts#runProviderDay` (session.ts:1194-1200), followed by
  `trimConversation` (session.ts:809-813).
- `lat.md/runner-internals.md#Turn transcripts` describes `boundToolResultData` as the
  boundary that preserves decision-critical fields; this second cut bypasses it for
  results under the 512 KiB bound.

**Impact.** A result just under the bound (e.g. a 100k-char observation) is cut to its first
2,000 characters in the conversation. Late `alerts`/`deadlines` are only safe if the result
was oversized enough to be bounded.

**Fix.** Apply the decision-critical preview before the preview cut for any result over the
preview size, or keep the newest round's tool results at a larger cap and collapse only
older rounds. Persist a digest plus the bounded preview with the phase commit so the loss is
auditable.

## PBT-08 - Medium - Critical preview misses notices and can corrupt its JSON

**Symptom.** `decisionCriticalPreview` preserves only alerts, deadlines, cash flow and
top-level herd care. It ignores notices and work-order holds. The `CRITICAL:` string is then
sliced to 1,200 characters, which can cut the JSON mid-object, and the conversation's
2,000-char slice can cut it again.

**Evidence.**
- `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview`,
  dispatcher-transcript.ts:185-243 (alerts/deadlines 199-228; cashFlow 229-231; herdCare
  232-241; no notices).
- `#boundToolResultData`, dispatcher-transcript.ts:246-281, `criticalText` slice at
  263-269; `MAX_CRITICAL_RESULT_PREVIEW_CHARS` = 1,200 (limits.ts:26).
- Second cut: `src/farmbench/providers/conversation.ts#toolResultContent`,
  conversation.ts:142-144.
- Call site: `src/farmbench/runner/dispatcher.ts#invokeTool`, dispatcher.ts:1054.

**Impact.** An oversized read can lose notice-borne enabling tools and due dates, and the preview string can be invalid JSON exactly where it claims to be decision-critical.

**Fix.** Add notices (and paused work orders) to `decisionCriticalPreview`; build the critical block under an explicit character budget with per-record trimming so it is always valid JSON; place the marker after the complete critical object; and do not re-slice a bounded result in the conversation layer.

## PBT-09 - Medium - The 200-name text tool cap hides 300+ tools

**Symptom.** `MAX_PROMPT_TOOL_NAMES` = 200 is applied to the text `Available tools:` line. 517 tools are registered. The prioritized set is alert/deadline/notice enabling tools, `EXPANSION_TOOL_NAMES`, information-domain tools and profit levers; everything else is registry order. Core verbs such as `plant_field`/`harvest_field`/`sell_spot` are not in the priority set.

**Evidence.**
- `src/farmbench/providers/prompt.ts#MAX_PROMPT_TOOL_NAMES` (prompt.ts:217),
  `#visibleToolNames` (prompt.ts:321-371), `#EXPANSION_TOOL_NAMES` (prompt.ts:236-268),
  `#CORE_TOOL_ARGUMENTS` (prompt.ts:159-211, used only for signatures).
- `src/farmbench/tools/registry.ts#providerVisibleTools` (registry.ts:968-970).
- Committed manifest: `docs/reference/tools.json` `toolCount: 517`. Measured from
  `docs/reference/tools/*.json`: average name length 17.41; the first 200 names render to
  3,878 chars; all 517 to 10,051.
- Docs disclose the cap: `lat.md/providers.md#Prompt module`.

**Impact.** A text-only model (the default protocol is fenced JSON,
`PROMPT_TEMPLATE_LINES`, prompt.ts:143-156) cannot discover most of the tool surface; native schemas carry it only for native-call adapters.

**Fix.** Scale the cap with the prompt budget, add `CORE_TOOL_ARGUMENTS` keys to the priority set, and publish `toolsOmitted` (count and ids) on `PromptWindow`.

## PBT-10 - High - Native schema payload is not counted or checked against context

**Symptom.** `providerToolsForSession` is always sent, but `toolSchemaChars` is zero for the `default` and every `fallback:` discovery source. No preflight compares schema size to the context. The window can report a fit while the request cannot fit.

**Evidence.**
- `src/farmbench/providers/session.ts#runProviderDay`: tools built at session.ts:761-763,
  sent at 944-960, `includeToolSchemaChars` at 764-769.
- `src/farmbench/providers/discoverObservationChars` (session.ts:336-411).
- `src/farmbench/season/orchestration.ts` preflight without `expectedContextTokens`
  (orchestration.ts:608-613); `src/farmbench/providers/preflight.ts#preflightProvider`
  only checks a context when supplied (preflight.ts:140-148).
- Measured from the committed schema manifest: about 1,556,000 chars (~389k tokens) for
  all 517 tools; about 431,000 chars for the `'*'` subset alone.
- A 400 context error classifies as `CONTEXT_OVERFLOW` and
  `src/farmbench/runner/failure-classification.ts#providerAttribution` attributes it to the
  agent (`lat.md/error-model.md#Provider failures`).

**Impact.** On small-context models the request overflows before the agent acts, and the failure is attributed to the agent rather than to prompt sizing.

**Fix.** Always count the schema payload (cache it per phase), subtract it before `maxPromptChars`, pass `expectedContextTokens` at preflight, and fail the season early with a harness/configuration error instead of an agent-attributed overflow.

## PBT-11 - Medium - Deterministic adapters advertise no context; shipped script is a no-op

**Symptom.** `MockProvider` and `ScriptedProvider` are constructed with `contextTokens: 0`, so `discoverObservationChars` always takes `fallback:invalid-context` (degraded, 12k). The shipped scripted step returns no calls, so it cannot drive a busy day.

**Evidence.**
- `src/farmbench/season/cli.ts#createSeasonAdapter`, season/cli.ts:647-655.
- `src/farmbench/providers/session.ts#discoverObservationChars`, session.ts:377-385.
- `src/farmbench/providers/scripted.ts#ScriptedProvider`, scripted.ts:52-123;
  `src/farmbench/providers/mock.ts#MockProvider`, mock.ts:14-61.

**Impact.** The only deterministic season path always runs the degraded window, and it cannot produce the busy-day prompt the audit needs without a custom script.

**Fix.** Advertise a real deterministic context (e.g. the benchmark's default window in tokens) and ship a busy-day script fixture for budget exercises.

## PBT-12 - Medium - Deadline losses are only partially recorded

**Symptom.** The alert floor keeps at most 8 deadline-bearing alerts past the ranked cap; `droppedDeadlineAlertIds` keeps at most 8 ids; deadline rows dropped by the floor cut are not recorded at all; observability-driven losses are not recorded either.

**Evidence.**
- `src/farmbench/providers/prompt.ts`: `MAX_PROMPT_DEADLINE_ALERT_FLOOR` = 8
  (prompt.ts:225), floor at 718-726, id cap `MAX_DROPPED_DEADLINE_ALERT_IDS` = 8
  (prompt.ts:230), recording at 739-743, window field at 931-933.
- Floor payload keeps `deadlines.slice(0, 8)` (prompt.ts:464-471).
- Deadline list can exceed 8: observe-views.ts:5120-5150 (3-day obligations/scheduled,
  60-day named, RMA cutoff).
- `src/farmbench/runner/observability.ts#applyObservability` at `delayed` filters alerts
  (observability.ts:226-230); no deadline loss record.

**Impact.** An auditor cannot tell whether a deadline was never known, was dropped by the alert cap, was dropped by the floor cut, or was removed by fidelity.

**Fix.** Emit one bounded `lostDeadlines` list with `{id, dueDay, enablingTool, cause}` and a total count, fed by all three causes.

## PBT-13 - Medium - Trimmed observations keep stale notice counts

**Symptom.** After the prompt notice cut the observation still carries the original `noticeCount` (and no `noticesDropped`), so the prompt says more notices exist than it shows. At `delayed` fidelity the same happens because notices are filtered without republishing counts.

**Evidence.**
- `src/farmbench/providers/prompt.ts#buildDayPrompt` notices step, prompt.ts:702-708
  (`{ ...value, notices: value.notices.slice(-25) }`).
- `src/farmbench/runner/observability.ts#applyObservability` delayed branch,
  observability.ts:213-240 (missing branch does republish, 242-274).
- `src/farmbench/engine/observe-views.ts` publishes `noticeCount`/`noticesDropped`,
  observe-views.ts:6036-6037; `lat.md/tools.md#Observations` says the counts are computed
  from the same merged list.

**Impact.** The agent cannot tell that 75 notices were hidden, so it may not call the paging tool.

**Fix.** Recompute `noticeCount` and `noticesDropped` whenever the notice list is filtered.

## PBT-14 - Low - Floor cut can leave the prompt over budget with `overflow` false

**Symptom.** When the 4,000 floor is larger than `maxPromptChars`, the cut is made against the floor. The prompt can end up over `maxPromptChars` while `overflow` is false because `truncated` is true. The window records the pre-floor `maxPromptChars`, not the effective budget.

**Evidence.**
- `src/farmbench/providers/prompt.ts#buildDayPrompt`: floor call, prompt.ts:883-905;
  `overflow` at 925.
- `src/farmbench/providers/session.ts#runProviderDay`: floor at session.ts:608-612,
  `minPromptChars` at 801.
- Test `tests/unit/providers/p0-prompt-pipeline.test.ts` pins this behavior ("a configured
  floor cuts with a marker"; "an unviable floor still reports overflow").

**Impact.** An operator reading the window sees `truncated: true` and a small
`maxPromptChars`; nothing states the actual budget the prompt was cut to.

**Fix.** Add `effectivePromptBudgetChars`/`floorApplied` to `PromptWindow` and record it in
the transcript.

## PBT-15 - Low - `contextFloorChars` has no reader

**Symptom.** `ProviderDayResult.contextFloorChars` is set when the floor exceeds the discovered window, but nothing reads it and the attempt manifest drops it.

**Evidence.**
- `src/farmbench/providers/session.ts#ProviderDayResult`, session.ts:169; producer at
  708-710.
- `src/farmbench/season/attempt.ts#executeAttempt` copies context fields at
  attempt.ts:612-616 without it.
- `rg contextFloorChars src` returns only session.ts.

**Impact.** The manifest cannot show that a run was assembled against a floor rather than its discovered window.

**Fix.** Carry it into the attempt manifest/warnings or delete it.

## PBT-16 - Low - Published options and helpers with no provider-session caller

**Symptom.** Several `PromptBuildOptions` and helpers exist but are never exercised by the live provider loop: `preserveDecisionSections`, `promptContentHash`, `signatureSelection`, `includeStructuredMemory` (only human play), `maxToolNames` (only human play), and `compareToolSchemaParity` (no caller anywhere).

**Evidence.**
- `src/farmbench/providers/prompt.ts#PromptBuildOptions`, prompt.ts:100-127; the only
  reader of `preserveDecisionSections` is the opportunities step (prompt.ts:836-846).
- `src/farmbench/providers/session.ts#runProviderDay` passes none of them,
  session.ts:783-805.
- `src/farmbench/runner/play.ts#playPromptParityReport` passes
  `includeStructuredMemory`/`maxToolNames`, play.ts:306-319.
- `src/farmbench/providers/session.ts#compareToolSchemaParity`, session.ts:1412-1456;
  `rg compareToolSchemaParity src` finds no external caller.

**Impact.** The audit rule treats an uncalled published helper as a defect: the behavior it promises is not proven live.

**Fix.** Wire or delete each; at minimum cover `promptContentHash` in the live session so archived prompts are verifiable (PBT-05).

## PBT-17 - Low - Trim literals are unnamed and drifted from the docs

**Symptom.** The caps 25 notices, 5 transcript entries, 25 postings, 25 events, 25 alerts, 8 deadline extras and 8 dropped ids are literals. The docs already disagree with the code ("newest 25 notices").

**Evidence.** `src/farmbench/providers/prompt.ts`:222-230, 583, 705, 712, 724, 768, 781,
814-815; `lat.md/providers.md#Agent observability`; `lat.md/finance.md#Idempotent
settlement and observation parity`.

**Impact.** Silent drift between documented and actual trimming.

**Fix.** Export named constants and cite them (or generate the doc sentence) from `lat.md`.

## PBT-18 - Low - Sleep never wakes on a deadline

**Symptom.** A multi-day sleep interrupts only for zone/pen alerts or an active withdrawal, never for a due deadline. A deadline the prompt trimmed away therefore cannot interrupt the sleep.

**Evidence.**
- `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`
  (zone-observation.ts:102-117), consumed by
  `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (phase-controller.ts:61).
- `lat.md/simulation.md#Sleep and multi-day advance` documents the wake set.

**Impact.** The agent can sleep past a due date that was never in its prompt.

**Fix.** Either add near-term deadline alerts to the wake policy (a documented choice) or state in the prompt that sleeping near a due date is unsafe.

---

## Cross-cutting notes

- **No probe was run.** The runner brief forbids tests, benchmarks and long seasons, so the
  fixed-seed `ScriptedProvider`/`MockProvider` season described in the audit prompt is
  replaced by the file/symbol live-caller chains above. The shipped scripted season adapter
  is a no-op anyway (PBT-11), so a busy-day script would have to be written first.
- **What holds.** Window discovery and its degraded labels, the 4k floor, the ordered trim
  loop with `trimmedSections`, the alert deadline floor, the floor's nearest-deadline slice,
  enabling-tool validation, the 512 KiB result bound with digest, and the
  `overflow → CONTEXT_OVERFLOW → non-rankable context_overflow` path are all traced to live
  callers.
- **What does not hold.** The notice slice, the floor's coverage, reduced-observability
  accounting, the schema-vs-context budget, and the post-run evidence chain (transcript.json,
  prompt text, provider-turn retention) are documented guarantees without a live,
  observable, lossless implementation.
