# 03 — Notice cap and character floor

## Scope

The 25-notice cap must prioritise severity, not insertion order. Truncation must respect the 12,000-character budget and the 4,000-character floor.

## Design intent

- `lat.md/providers.md#Agent observability` — the engine-side observation slice is actionable-first with `MAX_OBSERVED_NOTICES = 100`, pond notices ahead of generic actionable ones, passive notices only filling the remainder; "the prompt-side cap keeps the newest 25". `buildDayPrompt` defaults to 12,000 characters and `runProviderDay` floors the usable window at `MIN_USABLE_PROMPT_CHARS = 4000`.
- `lat.md/tools.md#Observations` — notice volume is capped by one bounded, actionable-first slice; `noticeCount` and `noticesDropped` come from the same merged list.
- Code: `src/farmbench/engine/observe-views.ts` (`MAX_OBSERVED_NOTICES`, notice slice), `src/farmbench/providers/prompt.ts` (`notices` trim step, `truncatePromptToFloor`), `src/farmbench/providers/session.ts` (`MIN_USABLE_PROMPT_CHARS`, `runProviderDay`).

## 3.1 Notice cap — `runtime-probed` (fail)

The observation notice list is sorted by `byId` (`src/farmbench/engine/observe-views.ts`), not by severity or recency. `NoticeObservation` has no `severity` field (`noticeHasSeverityField: false`), even though `noticeSeverity(code)` exists.

In the flooded state (150 notices, with a high-severity `MACHINE_BREAKDOWN` notice inserted at index 3):

- Observation keeps 100 notices (`noticeCount: 150`, `noticesDropped: 50`) — the early high-severity notice is dropped by the engine slice.
- The prompt-side trim step `value.notices.slice(-25)` keeps `NOT-125`..`NOT-149` (25 entries) and drops `MACHINE_BREAKDOWN` (`highSeverityNoticeKept: false`).
- When the same high-severity notice is inserted last (index 149), it survives (`noticeCapHighLast.keptHighSeverity: true`), proving survivors are chosen by id/insertion order, not severity.

The 25-notice cap therefore does **not** prioritise severity. This is a requirement gap: the implementation matches the docs ("newest 25") rather than the perception test's severity expectation.

## 3.2 Character budget and floor — `runtime-probed` (partial / fail under flood)

- **12,000 budget**: respected in the default-window flood run (`promptChars: 11999 <= 12000`, `truncated: true`).
- **4,000 floor when the payload fits**: a light world truncated at `maxObservationChars: 10` produces `promptChars: 3999`, `truncated: true`, marker present.
- **4,000 floor under flood — fail**: the errored-floor payload for the flooded state is 5,709 characters (8 critical alerts + 8 dropped critical + 8 dropped warnings + 7 deadlines + 8 nearest deadlines). `truncatePromptToFloor` computes `needed` and returns `null` when `budget <= needed`, so `buildDayPrompt` does not truncate: `promptChars: 95034`, `overflow: true`, no truncation marker. Through `runProviderDay` this becomes `outcome: "context_overflow"` (no provider call is made).

## 3.3 Schema-character accounting — `runtime-probed` (root cause in provider runs)

`runProviderDay` counts the full native tool-schema JSON against the window:

- `providerToolsForSession` = 520 tools, `JSON.stringify(tools).length` = **1,816,083 chars**.
- With a listed model (`contextTokens: 4000` → `budgetChars: 16000`), `toolSchemaChars = 1816083`, so `maxPromptChars = 0`. Every prompt falls back to the 4,000 floor; the flooded state then hits the `null` floor path and returns `context_overflow`.
- A normal (non-flooded) world with the same discovered window still completes, but truncated to the 4,000 floor (`promptChars: 3999`).

## State changes, rejection codes, score effects

None. No state was mutated. The `context_overflow` outcome is a harness-side failure class, not a tool rejection code; no `tool-codes.ts` rejection code is produced by this path.

## Verdict

**Fail** on notice severity priority and on the 4,000-floor guarantee under flood; the 12,000 budget works when the default window is used.

