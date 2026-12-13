# Stage: truncation

Design intent: `lat.md/providers.md#Agent observability` says `buildDayPrompt` defaults to a 12,000-character observation budget, the usable window is floored at 4,000 characters, and `truncatePromptToFloor` keeps a marker plus at most 8 critical alerts and 8 nearest deadlines. The prompt asks that truncation respects the 12,000-character budget and the 4,000-character floor.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `buildDayPrompt` options and `PromptWindow`. |
| Reachable | Yes | every day prompt. |
| Executed | Yes | `maxPromptChars = maxObservationChars - toolSchemaChars - outputReserveChars`, then the floor cut (`src/farmbench/providers/prompt.ts:670-690`, `:875-895`). |
| Effective | Yes | floor = `Math.max(maxPromptChars, options.minPromptChars)` and the cut returns null only if even the critical payload cannot fit (`:880-884`, `:477-481`). |
| Observable/recoverable | Yes | `truncated: true` and the window record are emitted (`:932`). |
| Settled/durable | N/A | per-prompt. |
| Repeatable/economical | Yes | deterministic trim order. |

## Per-stage trace

- **Budget:** default `maxObservationChars = 12_000` (`:497`); session resolves the same default (`src/farmbench/providers/session.ts:300-346`).
- **Floor:** `MIN_USABLE_PROMPT_CHARS = 4_000` (`src/farmbench/providers/session.ts:262`), passed as `minPromptChars` (`:438-446`).
- **Trim order:** notices, alerts, transcript, postings, events, then other sections; each step is skipped when the section is already small (`:694-820`).
- **Floor payload:** marker + up to 8 critical alerts + 8 nearest deadlines + dropped warning ids/causes/enabling tools + memory/opportunities when preserved (`:375-481`).
- **Failure mode:** `null` only for a genuine context overflow, which the caller reports rather than aborting silently (`:477-481`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor`.
- **Evidence class:** source-verified.

## Notes

The floor and the critical payload are respected; the dropped-critical bookkeeping is published on the window record. No finding in this stage.
