# Notice cap and character floor

## What the design promises

- `lat.md/providers.md#Prompt module`: `buildDayPrompt` defaults to a 12,000-character observation budget; `runProviderDay` floors the window at `MIN_USABLE_PROMPT_CHARS` = 4,000; "Notices are capped at the newest 25."
- `lat.md/providers.md#Agent observability`: `truncatePromptToFloor` returns `null` only for genuine context overflow.

## What the code does (source-verified)

- `buildDayPrompt(session, round, maxObservationChars = 12_000, ...)`: `maxPromptChars = max(0, maxObservationChars - toolSchemaChars - outputReserveChars)`. `runProviderDay` passes `maxChars = max(discovered.maxChars, floorChars)` with `floorChars = options.minPromptChars ?? MIN_USABLE_PROMPT_CHARS` (session.ts:550-554, 725-749), so the 12k budget is real but the 4,000 floor can raise it.
- The first trim step is `notices`: `value.notices.slice(-25)` when over 25.
- If the prompt is still over budget and `minPromptChars > 0`, `truncatePromptToFloor` cuts at `max(maxPromptChars, floor)`. If it returns `null`, `window.overflow` is true and `runProviderDay` ends the day with `context_overflow` (session.ts:797-843) - it never sends an over-budget prompt.

## Finding: the notice slice is by id, not recency or severity

`src/farmbench/engine/observe-views.ts` (lines 5209-5213) ends notice assembly with `.sort(byId)`, and `byId` is `compareCodeUnits` on the id (`observe-alerts.ts#byId`). `prompt.ts` then takes `slice(-25)`, i.e. the 25 lexicographically largest notice ids - not the newest and not the most severe. Notice ids are `NOTICE-...` with optional `-2`-style suffixes from `uniqueNoticeId`, so id order only approximates insertion order and says nothing about severity. The docs say "newest 25"; the code does neither newest nor severity.

**Observed state changes / codes / score effects:** none on settlement - the trim is observation-only and the dropped slice is still available to the floor's critical-alert retention. The effect is perception: a recent high-severity notice can be sliced out while an old low-severity id survives, and the enabling-tool loop in `visibleToolNames` iterates the same id order.

**Fix:** in `prompt.ts` trim step `notices`, sort by `(severity rank, day, id)` (or slice recency before the `byId` sort in `observe-views.ts`) and publish the dropped notice ids; alternatively correct `lat.md/providers.md` to state the id-order rule if it is intentional.
