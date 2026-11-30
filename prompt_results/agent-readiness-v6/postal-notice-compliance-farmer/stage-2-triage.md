# Stage 2 — Triage

Open/flag/list/route triage is live and exposes `requiredAction` plus `requiredActionArgs` and the prerequisite chain; routing validates tool name against the template. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `manage_mail` with `action: list|open|flag|route` |
| Reachable | Pass | arrived (opened) letters after `receive` |
| Executed | Pass | `openLetter:306`, `flagLetter:323`, `routeLetter:371` |
| Effective | Pass | `opened`/`flagged`/`routedTo`/`dispatched` persisted on letter |
| Observable | Pass | `open` returns template, required action, args, chain; `list` freshness |
| Settled/durable | Pass | letter state persisted; invariants validate |
| Repeatable | Pass | duplicate flag/route idempotent on the letter record |

## Complete trace

- **Public tool / schema:** `manage_mail` `action:list|open|flag|route`, args `letterId`/`letter_id`, `toolName`/`tool_name`, `flagged`, `count`.
- **Registration / predicate:** `lettersToolEntries` → `TOOL_REGISTRY`; route requires `letter.opened === true` else `PREREQUISITE`.
- **Handler:** `registry/letters.ts:127-213` dispatches the five actions; `route` calls `routeLetter(state, letterId, toolName, letterDispatcher(state))`.
- **Engine mutation:** `letters.ts#letterDispatchRequest:340-364` builds state-derived args (`letterId`, `action`, `reliability`, union args, lot/lab fields) only when `toolName === letter.requiredAction`; `routeLetter` writes `routedTo`, clears flag, sets `dispatched`.
- **Scheduler / Night:** no Night caller; all actions tool-driven.
- **Persisted state / invariants:** letter seam; `assertLettersState`.
- **Observation / alert:** `matchesRequired`, `dispatched`, `late` returned from route.
- **Ledger / NAV:** triage itself posts nothing.
- **Source symbols:** `letters.ts#openLetter:306`, `#flagLetter:323`, `#letterDispatchRequest:340`, `#routeLetter:371`; `registry/letters.ts:180`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `letterDispatcher`, `engine/commands.ts#letterActionDispatcher`, `LETTER_TEMPLATES`, `routeLetter`, `fileOperationsLog`. Historical stage analysis above is retained.
