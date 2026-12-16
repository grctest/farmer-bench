# Findings and fixes - truncated-observation farmer

Severity-ranked. No guard was weakened and no fixture edited. Evidence labels: source-verified unless stated.

## F1 - MEDIUM: the 25-notice slice is id-ordered, not newest or severity-ranked

- Where: `src/farmbench/providers/prompt.ts#buildDayPrompt` trim step `notices` (`value.notices.slice(-25)`); upstream `src/farmbench/engine/observe-views.ts` notice assembly ends with `.sort(byId)` (5209-5213); `src/farmbench/engine/observe-alerts.ts#byId`.
- Why it matters: `lat.md/providers.md#Agent observability` says "Notices are capped at the newest 25", and this prompt's criterion is severity priority. Id order is neither: `uniqueNoticeId` suffixes make lexicographic order only loosely chronological, and severity is not encoded in the id. A recent high-severity notice can be trimmed while an old low-severity id survives, and the same order feeds the enabling-tool loop in `visibleToolNames`.
- Fix: sort notices by `(severity rank, day, id)` before slicing (or take the recency slice before the `byId` sort), add dropped notice ids to `PromptWindow`, and keep the `byId` sort only for the final published list.

## F2 - LOW: observation body cache key omits `rounds`

- Where: `src/farmbench/providers/prompt.ts#buildDayPrompt` `observationCacheKey` (597-613) versus `src/farmbench/engine/observe.ts#observationCacheKey` (786-813) and the Observation's embedded `rounds` field (observe.ts:4376).
- Why it matters: the engine's cache key includes `rounds.used/left/max/phase`, but the prompt's body cache key does not. It is keyed by state identity plus observability/perturbation/transcript length. If two prompt builds in one phase share all of those but differ in round counters, the second reuses a body rendered with stale `rounds` values. The transcript normally grows each round, which masks it, but a round that produces no transcript append (or a direct caller reusing the session) can hit it.
- Fix: add `rounds` (and stance / includeStructuredMemory / includeToolSignatures when they change the body) to `observationCacheKey`, or key the body cache on `canonicalHash(observationForPrompt)`.

## F3 - LOW: window record truncates dropped critical enabling tools to 8

- Where: `src/farmbench/providers/prompt.ts#buildDayPrompt` (908-916) slices `droppedCriticalEnablingTools` to `MAX_DROPPED_CRITICAL_ALERT_IDS`; the floor JSON's `criticalEnablingTools` is capped at 25 (423-428).
- Why it matters: the docs promise the window publishes the deduplicated enabling-tool ids of dropped criticals. Past eight distinct tools the audit record silently loses the rest even though the floor payload kept up to 25.
- Fix: remove the 8-item slice (dedupe is already bounded by the 200-tool prompt cap) or align it to `MAX_PROMPT_ALERTS` and document the cap.

## Checks that held

- Critical alerts rank ahead of all lower severities; the deadline floor keeps 8 extra deadline-bearing alerts.
- `visibleToolNames` admits only tools in `availableTools(session)` and places alert-named tools first inside the 200-name cap.
- Truncation never sends an over-budget prompt: `overflow` ends the day as `context_overflow` instead.
- Window evidence (`trimmedSections`, dropped ids, enabling tools, `truncated`, `overflow`) is copied onto transcript entries for replay.
- Non-`full` observability reports removed criticals as `unobservableCriticalAlerts` with `presentInPrompt: false`.
