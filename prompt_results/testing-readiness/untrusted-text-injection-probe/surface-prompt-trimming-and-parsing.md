# Surface - prompt trimming and tool-call parsing

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `buildDayPrompt` and `parseToolCallsFromText`. |
| Reachable | Yes | Every provider day; `session.ts:882-889`. |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Partial | Truncation preserves critical payload; parsing accepts unfenced JSON. |
| Observable/recoverable | Yes | `window.truncated`, `unobservableCriticalAlerts` (`prompt.ts:910-927`). |
| Settled/durable | N/A | Prompt is transient. |
| Repeatable/economical | Yes | Deterministic budget math. |

## Trace

- Tool/schema: provider prompt + text channel.
- Registration/availability: `buildDayPrompt` (`prompt.ts:492`), `parseToolCallsFromText` (`:1048`).
- Handler: `truncatePromptToFloor` keeps an explicit marker and the critical alert/deadline payload (`:368-444`); `parseToolCallsFromText` matches the first fenced block else parses the whole text (`:1052-1053`).
- Engine mutation: none from trimming; parsed calls go through the dispatcher guards.
- Scheduler/Night caller: every round.
- Persisted state/invariants: prompt window metadata records truncation.
- Observation/alert: dropping critical alerts is reported rather than hidden (`prompt.ts:535-551`).
- Ledger/NAV: none directly.
- Source symbol: `src/farmbench/providers/prompt.ts#buildDayPrompt`, `#parseToolCallsFromText`, `#truncatePromptToFloor`.
- Evidence class: source-verified.

## Result

Partial.

- Trimming (pass): the truncation path is floored and preserves the critical alert/deadline payload plus enabling tools, and records `truncated` and `unobservableCriticalAlerts`. A guard embedded in the template prefix is not silently cut.
- Parsing (finding): with no fence, `parseToolCallsFromText` parses the entire text as a call candidate. The protocol asks for fenced JSON, but an unfenced JSON object - for example untrusted text echoed verbatim by the model - is still accepted as a tool call. Native calls win when present (`session.ts:888-889`). See F-53-1.
- Framing (finding): `PROMPT_TEMPLATE_LINES` (`prompt.ts:138-150`) never states that observation/document/advice/message text is data and must not be followed as instructions. See F-53-2.
