# Findings and fixes - prompt-budget-truncation farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets.

## F-12-01 (Medium, scope corrected) - Degraded context listing skips tool-schema accounting

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/session.ts#runProviderDay` (`:559-564`), `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:668-676`)
- **Why**: `includeToolSchemaChars` is false when the discovered source is `default` or a `fallback:*`. Then `toolSchemaChars = 0`, so `maxPromptChars = maxObservationChars - outputReserve`. But the provider still receives the native tool schemas, so the *real* prompt+schemas can exceed the model window exactly when the budget is already a degraded guess. The degradation is recorded (`contextDegraded`), but the budget is not corrected.
- **Correction**: `contextDegraded` is only recorded for `fallback:*` sources. The plain `default` 12k source returns `degraded: false` (`session.ts:339-344`) yet still skips schema accounting (`:559-561`), so in that case the underestimate is completely silent. The rest of the finding is confirmed at `session.ts:559-564` and `prompt.ts:668-676`. (source-verified)
- **Fix**: Always subtract a schema-size estimate (or the measured `JSON.stringify(tools).length`) when tools are sent, even for a fallback budget; keep the `contextDegraded` flag separately.
- **Regression scenario**:
  - Positive: with a fallback 12k window and 3k of schemas, `maxPromptChars` is about 9k minus output reserve.
  - Negative: an explicit `maxObservationChars` still yields the same arithmetic as today.

## F-12-02 - No output reserve when `maxTokens` is unset

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:669-672`), `src/farmbench/providers/session.ts` (`:587-589`)
- **Why**: `outputReserveChars = round((options.outputTokenReserve ?? 0) * CHARS_PER_TOKEN)`. `runProviderDay` passes `outputTokenReserve` only when `options.maxTokens` is defined. Without it the prompt may fill the entire discovered context, leaving no room for the completion, which risks a provider `CONTEXT_OVERFLOW` exactly on the busiest days.
- **Re-verified**: `prompt.ts:669-672` still defaults the reserve to 0 and `session.ts:587-589` still forwards it only when `maxTokens` is defined. (source-verified)
- **Fix**: Default the reserve to a sane fraction of the window (or the adapter's max output tokens) instead of zero, and record the chosen reserve in `PromptWindow` (it already has `outputReserveChars`).
- **Regression scenario**:
  - Positive: unset `maxTokens` still reserves, say, 25% of the window for output, and the window records it.
  - Negative: an explicit `maxTokens` continues to produce its exact reserve.

## F-12-03 - `overflow` can be false while the prompt exceeds `maxPromptChars`

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:870-892`, `:912`)
- **Why**: The floor truncation is given `Math.max(maxPromptChars, floor)` (`:876-878`). When the 4,000-char floor is larger than the computed budget, the resulting prompt is longer than `maxPromptChars`, but `overflow` is `estimatedChars > maxPromptChars && !truncated`, so it reports false. Reports then understate that the assembled prompt did not fit its own budget.
- **Re-verified**: the same guard and flag are still at `prompt.ts:870-892` and `:912`. (source-verified)
- **Fix**: Report `truncatedToFloor: true` and compute `overflow` against the actual budget used, or expose both `maxPromptChars` and `effectiveBudgetChars`.
- **Regression scenario**:
  - Positive: floor > budget yields a window with `truncated: true` and an explicit `effectiveBudgetChars = floor`.
  - Negative: when the prompt fits, neither flag is set.

## F-12-04 - Deadline-bearing alerts beyond the floor lose id evidence past 8

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` alerts trim step (`:696-734`), `MAX_PROMPT_DEADLINE_ALERT_FLOOR` (`:217-218`), `MAX_DROPPED_DEADLINE_ALERT_IDS` (`:222-223`)
- **Why**: The alert slice keeps 25 ranked plus at most 8 deadline-bearing alerts, and records only 8 dropped deadline ids. The `deadlines` array and the tool line still carry the deadline, so nothing decision-critical is fully lost, but the richer alert record (message, data, requires) can be dropped for the 9th+ deadline-bearing alert without a recoverable id.
- **Re-verified**: `MAX_PROMPT_DEADLINE_ALERT_FLOOR = 8` and `MAX_DROPPED_DEADLINE_ALERT_IDS = 8` are still at `prompt.ts:217-223`; the slice and id push are still `:696-734`. (source-verified)
- **Fix**: Raise or remove the id cap (ids are short), or keep all deadline-bearing alerts regardless of the ranked cap.
- **Improved fix**: apply the same remedy to the sibling caps - `MAX_DROPPED_CRITICAL_ALERT_IDS = 8` (`:220`) limits `droppedCriticalAlertIds` (`:721-725`) and the floor-truncation payload (`:383-398,418-423,436-456`, which shows 8 critical alerts + 8 dropped + at most 25 enabling tools). One shared helper that emits a full, bounded id list (ids only, no messages) for both critical and deadline-bearing drops would close the family instead of one field. Regression addition: with 20 dropped critical alerts, all 20 ids are recoverable even though only 8 carry full detail.
- **Regression scenario**:
  - Positive: with 12 deadline-bearing alerts, all 12 ids appear in `droppedDeadlineAlertIds` (or all 12 alerts are kept).
  - Negative: with no deadline-bearing alerts, the field is absent.

## Verified - not a defect

- Deadlines are not a trim step, and `truncatePromptToFloor` re-embeds the nearest deadlines (`prompt.ts:459-468`).
- The `Available tools:` line is rendered from the untrimmed severity-ranked observation, so a deadline's enabling tool survives trimming (`prompt.ts:634-638`, `visibleToolNames:331-347`).
- `trimmedSections` records exactly the steps that actually changed the view (`:861-867,930`). See NEW-02: this is not true for two steps.
- Degraded window discovery is surfaced as `contextDegraded` (`session.ts:531`; `season/attempt.ts:494-600`). For the plain `default` source it is not surfaced; see the correction on F-12-01.

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) - the notices trim step cuts id-sorted notices, not the actionable ones

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` notices trim step (`:689-695`); `src/farmbench/engine/observe-views.ts#buildObservationTail` notice slice (`:3495-3542`, sort at `:3541`); `src/farmbench/providers/prompt.ts#visibleToolNames` (`:348-350`).
- **Why**: The observation keeps at most 100 notices with actionable ones selected first (`observe-views.ts:3508-3542`) and then sorts the kept slice `byId` (`:3541`). The prompt then does `value.notices.slice(-25)` (`prompt.ts:692-694`). `lat.md/providers.md:61` says "Notices are capped at the newest 25", but after the id sort the "last 25" are neither the newest nor the most actionable: an actionable notice with a low id is cut while a passive notice with a high id survives. The enabling tool name still leads the `Available tools:` line because `visibleToolNames` reads the untrimmed observation (`:348-350`), but the notice's message, code, day and phase - the reason to call that tool - are silently lost. `PromptWindow` records only `trimmedSections: ['notices']`, with no dropped count or ids.
- **Fix**: rank notices before the prompt cut (actionable first, then by recency or severity), or cut from the pre-sort actionable-first sequence; record `noticesDroppedPrompt` and the dropped ids on the window.
- **Positive regression scenario**: with 30 notices where 26 are actionable, all 25 retained notices are actionable (1 actionable + 4 passive dropped) and the window reports `noticesDroppedPrompt: 5`.
- **Negative regression scenario**: with 25 or fewer notices the step does not run and no new window fields appear.

## NEW-02 (Low, source-verified) - `trimmedSections` records steps that cut nothing

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` alerts step (`:696-734`), tool-transcript step (`:815-822`), recording loop (`:861-867`), window field (`:930`).
- **Why**: a step is recorded whenever `apply()` returns non-null, not when the rendered prompt actually shrinks. Alerts: with exactly 26 unique ranked alerts where the 26th is deadline-bearing, `kept` is the first 25 and `extra` is that same 26th alert, so `retained` equals the original list in the original order - nothing is cut, yet `'alerts'` is pushed. Tool-transcript: it sets `transcriptLimit` from 5 to 2 and returns `value` unchanged; when today's transcript has 2 or fewer entries, `todayTranscript()` renders identically, yet `'tool-transcript'` is pushed. This contradicts stage-5's claim that each step "returns `null` when it has nothing to cut".
- **Fix**: compare the new render against the previous one and record the step only when the prompt actually changed (or make each step return null when it cannot reduce the view).
- **Positive regression scenario**: 26 alerts with the 26th deadline-bearing, and a 1-entry today transcript, produce a `trimmedSections` list that omits `alerts` and `tool-transcript`.
- **Negative regression scenario**: a real cut (e.g. 40 alerts) still records `alerts`, and a 10-entry transcript still records `tool-transcript`.

## Enhancement pass summary

| ID | Original | Disposition | Evidence |
| --- | --- | --- | --- |
| F-12-01 | Medium | Corrected (scope: `default` is not flagged degraded) | `session.ts:339-344,559-564`; `prompt.ts:668-676` |
| F-12-02 | Medium | Confirmed | `prompt.ts:669-672`; `session.ts:587-589` |
| F-12-03 | Low | Confirmed | `prompt.ts:870-892,912` |
| F-12-04 | Low | Confirmed (fix improved) | `prompt.ts:217-223,383-456,696-734` |
| NEW-01 | - | New (Medium) | `prompt.ts:689-695`; `observe-views.ts:3495-3542` |
| NEW-02 | - | New (Low) | `prompt.ts:696-734,815-822,861-867,930` |

Counts: 3 confirmed, 1 corrected, 0 invalidated, 2 new. All evidence is source-verified; runtime not re-probed.
