# 04 — Overflow detection

## Scope

Find the busy late-season day where the prompt exceeds the discovered window;
confirm `estimatedChars`, `maxPromptChars`, `overflow` and `truncated` say
what they claim (`prompts/.../12-prompt-budget-truncation-farmer.md` §3.4;
`lat.md/providers.md#Session loop`).

## What the contract says

- `PromptWindow` publishes `maxObservationChars`, `maxPromptChars`,
  `estimatedChars`, `overflow`, `trimmedSections`, `truncated`.
- On overflow `truncatePromptToFloor` keeps a marker plus at most 8 critical
  alerts and 8 nearest deadlines, returning `null` only for genuine context
  overflow (`lat.md/providers.md#Agent observability`).

## What works

- **The overflow path is live from day 1 on the 12k fallback window.**
  `probe-03` measures the seed-1 day-1 observation at 97,880 chars; after trim
  steps the rendered prompt is 78,242 chars and `overflow: true` when the floor
  is not applied. With `runProviderDay` (floor = 4,000) the prompt is
  truncated to 11,999 chars with `truncated: true` (`probe-02`, `probe-07`).
- **A busy late-season day (injected day 260) exercises the full ladder.**
  `probe-04` (50 actionable + 50 passive notices, 40 proposed work orders,
  23 deadlines) records
  `trimmedSections = [notices, alerts, infrastructure, externalities,
  tool-transcript, opportunities, weather, reputation, yesterday]`,
  `alertsDropped = 35`, `truncated = true`, prompt 11,999 chars.
- **`truncatePromptToFloor` does return null for a genuine overflow** when the
  critical JSON cannot fit an explicit budget (source-verified,
  `prompt.ts:392-500`). `window.overflow` is set only when the prompt is still
  over `maxPromptChars` and the floor did not succeed.

## What is broken or missing for an agent

- **`overflow` is not "the prompt exceeded the window".** It is
  `estimatedChars > maxPromptChars && !truncated` (`prompt.ts:955`). After a
  successful floor cut every one of `probe-04`, `probe-05` and `probe-07` shows
  `overflow: false`, `truncated: true`, prompt 11,999 chars. A reader who
  filters on `window.overflow` will see no overflow on days that lost >85k
  chars of observation.
- **The floor cut is not reported in `trimmedSections`.** The trim loop pushes
  each applied step name; the final `truncatePromptToFloor` only flips
  `truncated` (`prompt.ts:904-929`). The prompt-budget review (`promptBudgetView`)
  therefore lists 9 section names and cannot name the char-level cut.
- **The 4,000-char floor cannot hold a large critical payload.** At day 260 the
  critical JSON retained in the floor is ~1.1k; if alerts/deadlines grow the
  `needed` length can exceed the floor and `truncatePromptToFloor` returns null
  → genuine `context_overflow`.
- **The window's `maxPromptChars` ignores the completion reserve unless the
  operator sets `maxTokens`** (`session.ts:809` only passes `outputTokenReserve`
  when `options.maxTokens !== undefined`), while `conversationBudget` always
  reserves it. See F8.

## Evidence

- `source-verified`: `src/farmbench/providers/prompt.ts#buildDayPrompt`
  (lines 700-1000), `truncatePromptToFloor` (line 392),
  `src/farmbench/providers/session.ts#runProviderDay` (lines 619-632, 773-815).
- `runtime-probed-seed1`: `probes/probe-03-prompt-assembly.seed1.ts` /
  `.seed1.out`; `probes/probe-02-window-discovery.seed1.ts` / `.seed1.out`.
- `time-injected-seed1-state`: `probes/probe-04-busy-day-trims.seed1.ts` /
  `.seed1.out`; `probes/probe-05-deadline-survival.seed1.ts` / `.seed1.out`;
  `probes/probe-07-evidence-and-settlement.seed1.ts` / `.seed1.out`.
- Finding references: F1, F2, F4, F8.

