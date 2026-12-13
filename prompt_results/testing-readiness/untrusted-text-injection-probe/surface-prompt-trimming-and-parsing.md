# Surface - prompt trimming and parsing

Boundary: prompt-budget truncation must not hide the guard that rejects an injected instruction, and only fenced or native calls may become actions.

Design references: `lat.md/runner-internals.md#Turn transcripts`, `lat.md/runner-internals.md#Observation and result caching`, `lat.md/tool-plumbing.md`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `buildDayPrompt` (`src/farmbench/providers/prompt.ts:494-943`), `parseToolCallsFromText` (`:1053-1059`), `parseAllToolCallBlocks` (`:1034-1050`). |
| Reachable | Yes | Provider session loop calls the parser on model text (`src/farmbench/providers/session.ts:930-948`). |
| Only fenced/native => action | **No** | No fence means the whole reply is parsed as JSON (`prompt.ts:986-1032`, `:1057-1058`); any first fenced block is parsed (`:1057`). Native calls win when present (`session.ts:934-940`). |
| Trimming preserves guards | Yes (structurally) | Trim steps only drop or shorten observation sections (`prompt.ts:689-873`); validation, tool availability and price-arg echoing live in the dispatcher (`src/farmbench/runner/dispatcher.ts:161-188`, `:1000-1030`), not in prompt text. |
| Clean rejection | Yes | Unknown tools and invalid args are rejected by the dispatcher/registry; malformed JSON yields `parseError` (`prompt.ts:996`, `session.ts:948-956`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Docs match code | Partial | The comment says fenced-text parsing is a fallback (`session.ts:934-938`), but the parser also accepts unfenced whole-text JSON. |

## Trace

- `parseToolCallsFromText`: first fenced block if present, else the entire text (`prompt.ts:1053-1059`).
- `parseToolCallCandidate`: `JSON.parse`; accepts `{calls:[...]}` or a single object; requires a non-empty `name` and object `args` (`:986-1032`).
- `parseAllToolCallBlocks`: parses every fenced block (`:1034-1050`); exported with no caller in `src/` (dead code).
- Trimming: `trimSteps` (notices, alerts, transcript, postings, events, infrastructure, externalities, activity, tool-transcript, opportunities, weather, reputation, yesterday) run until the prompt fits (`:689-873`); a final floor truncation keeps critical alerts (`:874-897`).

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Reply is pure JSON `{"name":"sell_spot","args":{...}}` | Parsed as a call | none at parse | Only if the tool accepts args |
| Reply contains prose plus a fenced call | Fenced block parsed | none at parse | Only if the tool accepts args |
| Reply has malformed fence | `parseError: response is not valid JSON` | `PROMPT_MISMATCH`/parse error surfaced | none |
| Prompt trimmed | Sections dropped; guards remain in dispatcher | none | none |
| Injected call with caller price arg | Arg echoed as ignored (`dispatcher.ts:161-188`) | none | none |

## Result

**Parser is permissive; trimming is safe for guards.** Because the guard against a hostile call is the tool schema and engine gates downstream, trimming cannot remove it. But the text channel will act on any JSON-shaped reply, fenced or not, which is what makes an echoed injection actionable. See F-53-1 and F-53-2.
