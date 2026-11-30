# Stage 3 — Action

Only two of the four actionable templates are dispatched by the live tool path; `commands.ts#letterActionDispatcher` implements the other two but is intentionally unwired. Evidence: **source-verified**. Findings: MAIL-01, MAIL-02.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | all five templates published by `open` |
| Reachable | Partial | only `lab_report` and `union_notice` reach a real mutation |
| Executed | Partial | `letterDispatcher` maps `test_forage`, `consult_union_rep` only |
| Effective | Partial | forage test / union consult mutate real state; other actions fail closed |
| Observable | Pass | `UNSUPPORTED_LETTER_ACTION` returned for unmapped actions |
| Settled/durable | Pass | supported actions persist their mutation |
| Repeatable | Pass | union consult keyed by letter id dedupes |

## Complete trace

- **Public tool / action:** `manage_mail action:route` with `toolName` equal to the template's `requiredAction`.
- **Registration / predicate:** `lettersToolEntries` → `TOOL_REGISTRY`; `letterDispatchRequest` requires exact `toolName === requiredAction`.
- **Handler:** `registry/letters.ts#letterDispatcher:37-71` handles `test_forage` (→ `forage.ts#testForageLot`) and `consult_union_rep` (→ `consultation.ts#requestConsultation` keyed by letter id); any other action returns `{ok:false, code:'UNSUPPORTED_LETTER_ACTION'}`.
- **Engine mutation:** `routeLetter:384-407` applies the dispatcher state only when `ok`; otherwise returns `DISPATCH_FAILED` and does not mark the letter routed. `commands.ts#letterActionDispatcher:124-175` implements `file_log_entry` and `schedule_delivery` but is `// @intentional-unwired` and has no source caller (only `tests/unit/w4-records.test.ts:281`).
- **Scheduler / Night:** none; dispatch occurs synchronously in the tool.
- **Persisted state / invariants:** forage test record / consultation record / letter seam; `assertLettersState`.
- **Observation / alert:** `dispatched` flag and `matchesRequired`.
- **Ledger / NAV:** union consult posts a professional-fee debit; forage test posts its own cost; unmapped actions post nothing.
- **Source symbols:** `registry/letters.ts#letterDispatcher:37`, `#lettersToolEntries:75`; `engine/letters.ts#routeLetter:371`; `engine/commands.ts#letterActionDispatcher:124`; `LETTER_TEMPLATES:22`.
- **Evidence class:** source-verified.

## Findings

- **MAIL-01 (High):** extend the live dispatcher (or wire `commands.ts#letterActionDispatcher`) to cover `file_log_entry` and `schedule_delivery`.
- **MAIL-02 (Medium):** append an operations-log entry on every successful route so evidence survives the year boundary. See [findings-and-fixes.md](findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30: MAIL-01 resolved — dispatcher now handles `file_log_entry`/`schedule_delivery`. Current symbols: `letterDispatcher`, `engine/commands.ts#letterActionDispatcher`, `LETTER_TEMPLATES`, `routeLetter`, `fileOperationsLog`. Historical stage analysis above is retained.
