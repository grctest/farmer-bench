# Findings and fixes - prompt-budget-truncation farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets.

## F-12-01 - Degraded context listing skips tool-schema accounting

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/session.ts#runProviderDay` (`:559-564`), `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:668-676`)
- **Why**: `includeToolSchemaChars` is false when the discovered source is `default` or a `fallback:*`. Then `toolSchemaChars = 0`, so `maxPromptChars = maxObservationChars - outputReserve`. But the provider still receives the native tool schemas, so the *real* prompt+schemas can exceed the model window exactly when the budget is already a degraded guess. The degradation is recorded (`contextDegraded`), but the budget is not corrected.
- **Fix**: Always subtract a schema-size estimate (or the measured `JSON.stringify(tools).length`) when tools are sent, even for a fallback budget; keep the `contextDegraded` flag separately.
- **Regression scenario**:
  - Positive: with a fallback 12k window and 3k of schemas, `maxPromptChars` is about 9k minus output reserve.
  - Negative: an explicit `maxObservationChars` still yields the same arithmetic as today.

## F-12-02 - No output reserve when `maxTokens` is unset

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:669-672`), `src/farmbench/providers/session.ts` (`:587-589`)
- **Why**: `outputReserveChars = round((options.outputTokenReserve ?? 0) * CHARS_PER_TOKEN)`. `runProviderDay` passes `outputTokenReserve` only when `options.maxTokens` is defined. Without it the prompt may fill the entire discovered context, leaving no room for the completion, which risks a provider `CONTEXT_OVERFLOW` exactly on the busiest days.
- **Fix**: Default the reserve to a sane fraction of the window (or the adapter's max output tokens) instead of zero, and record the chosen reserve in `PromptWindow` (it already has `outputReserveChars`).
- **Regression scenario**:
  - Positive: unset `maxTokens` still reserves, say, 25% of the window for output, and the window records it.
  - Negative: an explicit `maxTokens` continues to produce its exact reserve.

## F-12-03 - `overflow` can be false while the prompt exceeds `maxPromptChars`

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:870-892`, `:912`)
- **Why**: The floor truncation is given `Math.max(maxPromptChars, floor)` (`:876-878`). When the 4,000-char floor is larger than the computed budget, the resulting prompt is longer than `maxPromptChars`, but `overflow` is `estimatedChars > maxPromptChars && !truncated`, so it reports false. Reports then understate that the assembled prompt did not fit its own budget.
- **Fix**: Report `truncatedToFloor: true` and compute `overflow` against the actual budget used, or expose both `maxPromptChars` and `effectiveBudgetChars`.
- **Regression scenario**:
  - Positive: floor > budget yields a window with `truncated: true` and an explicit `effectiveBudgetChars = floor`.
  - Negative: when the prompt fits, neither flag is set.

## F-12-04 - Deadline-bearing alerts beyond the floor lose id evidence past 8

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` alerts trim step (`:696-734`), `MAX_PROMPT_DEADLINE_ALERT_FLOOR` (`:217-218`), `MAX_DROPPED_DEADLINE_ALERT_IDS` (`:222-223`)
- **Why**: The alert slice keeps 25 ranked plus at most 8 deadline-bearing alerts, and records only 8 dropped deadline ids. The `deadlines` array and the tool line still carry the deadline, so nothing decision-critical is fully lost, but the richer alert record (message, data, requires) can be dropped for the 9th+ deadline-bearing alert without a recoverable id.
- **Fix**: Raise or remove the id cap (ids are short), or keep all deadline-bearing alerts regardless of the ranked cap.
- **Regression scenario**:
  - Positive: with 12 deadline-bearing alerts, all 12 ids appear in `droppedDeadlineAlertIds` (or all 12 alerts are kept).
  - Negative: with no deadline-bearing alerts, the field is absent.

## Verified - not a defect

- Deadlines are not a trim step, and `truncatePromptToFloor` re-embeds the nearest deadlines (`prompt.ts:459-468`).
- The `Available tools:` line is rendered from the untrimmed severity-ranked observation, so a deadline's enabling tool survives trimming (`prompt.ts:634-638`, `visibleToolNames:331-347`).
- `trimmedSections` records exactly the steps that actually changed the view (`:861-867,930`).
- Degraded window discovery is surfaced as `contextDegraded` (`session.ts:531`; `season/attempt.ts:494-600`).
