# Stage 5 — Evidence

A successfully routed letter does not append an operations-log entry in the live tool path; the only logging branch is the unwired `file_log_entry` action in `commands.ts#letterActionDispatcher`. Evidence: **source-verified**. Finding: MAIL-02.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `file_log_entry` tool exists separately; letter route returns `dispatched` |
| Reachable | Fail | letter route never calls `fileOperationsLog` / `appendOperationsLogEntry` |
| Executed | Fail | `letterDispatcher` has no log branch |
| Effective | Fail | no operations-log row records that a notice was actioned |
| Observable | Partial | `dispatched: true` on letter, but no durable log evidence |
| Settled/durable | Fail | log not persisted for routed letters (MAIL-02) |
| Repeatable | Pass | union consult dedupe by letter id prevents double action |

## Complete trace

- **Public tool / action:** `manage_mail action:route`; separate `file_log_entry` tool exists but is not invoked by route.
- **Registration / predicate:** `lettersToolEntries` → `TOOL_REGISTRY`.
- **Handler:** `registry/letters.ts#letterDispatcher:37-71` mutates state via forage/consult branches only.
- **Engine mutation:** `commands.ts#letterActionDispatcher:144-150` calls `fileOperationsLog` for `file_log_entry`, but that dispatcher is `@intentional-unwired` (no source caller). `operations-log.ts#fileOperationsLog` / `#appendOperationsLogEntry` are live for the explicit `file_log_entry` tool and scheduler completion, not for mailbox routing.
- **Scheduler / Night:** none for letter evidence.
- **Persisted state / invariants:** letter seam and consultation/forage records; no ops-log row from route.
- **Observation / alert:** `dispatched` flag is the only evidence in the current tool path.
- **Ledger / NAV:** no NAV change from logging.
- **Source symbols:** `registry/letters.ts#letterDispatcher:37`; `engine/commands.ts:1-5` (`@intentional-unwired`), `:124`, `:144`; `engine/operations-log.ts#fileOperationsLog`, `#appendOperationsLogEntry`.
- **Evidence class:** source-verified; committed-artifact for `lat.md/engine-support.md:17` which calls the unwired dispatcher "the live consumer pattern" (documentation drift, not changed here).

## Renewal (current source)

Renewed 2026-11-30: MAIL-02 narrowed — `file_log_entry` logs; other routes still leave no operations-log row. Current symbols: `letterDispatcher`, `engine/commands.ts#letterActionDispatcher`, `LETTER_TEMPLATES`, `routeLetter`, `fileOperationsLog`. Historical stage analysis above is retained.
