# Stage 4 — Expiry

Letter expiry and stale flags are disclosed; a stale or unmapped route fails closed with `DISPATCH_FAILED`/`UNSUPPORTED_LETTER_ACTION`, and a union consult keyed by letter id dedupes re-routing. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `list` publishes `expiresAt`, `fresh`; `lettersAlerts` publishes `daysToDue` |
| Reachable | Pass | due days come from `LETTER_TEMPLATES`; overdue letters alert high |
| Executed | Pass | `letterFresh`/`letterExpiry` derive from dated letter fields |
| Effective | Pass | late flag set in route result; unmapped action refused |
| Observable | Pass | `daysToDue`, `late`, `overdue` message with enabling tool |
| Settled/durable | Pass | expiry fields persisted on letter |
| Repeatable | Pass | re-request path via `manage_mail receive` (new batch) and union consult dedupe |

## Complete trace

- **Public tool / schema:** `manage_mail action:list|route`; route result publishes `late`.
- **Registration / predicate:** `lettersToolEntries` → `TOOL_REGISTRY`.
- **Handler:** `registry/letters.ts:127-147` computes `fresh` via `letterFresh(letter, today)`; `routeLetter:412-416` computes `late` from `letterExpiry`.
- **Engine mutation:** `letters.ts#lettersAlerts:440-464` filters unrouted arrived letters and grades overdue/flagged as high.
- **Scheduler / Night:** none; expiry is derived from state dates at read time.
- **Persisted state / invariants:** `LetterRecord.expiresYearIndex/expiresDay`, `routedTo`, `dispatched`.
- **Observation / alert:** `lettersAlerts` message "Overdue letter" with `enablingTool: manage_mail`.
- **Ledger / NAV:** no cash for expiry itself; unmapped actions post nothing.
- **Source symbols:** `letters.ts#letterExpiry:116`, `#letterFresh`, `#lettersAlerts:440`; `registry/letters.ts:127-147`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `letterDispatcher`, `engine/commands.ts#letterActionDispatcher`, `LETTER_TEMPLATES`, `routeLetter`, `fileOperationsLog`. Historical stage analysis above is retained.
