# Findings and fixes — the postal-notice compliance farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **MAIL-01 (was High) — RESOLVED.** `letterDispatcher` (`tools/registry/letters.ts:30-32`) now delegates to `engine/commands.ts#letterActionDispatcher`, which implements `test_forage`, `consult_union_rep`, `file_log_entry` and `schedule_delivery` (`:124-175`). `records_request` → `file_log_entry` and `delivery_confirmation` → `schedule_delivery` therefore mutate state, set `dispatched:true` and clear `UNSUPPORTED_LETTER_ACTION`. The dated "only two actions handled / dispatcher unwired" premise is stale (the `@intentional-unwired` comment applies to `executeCommand`, a different function).
- **MAIL-02 — partially resolved.** `records_request` routing now appends a `fileOperationsLog` row via the `file_log_entry` branch of `letterActionDispatcher`; the blanket "no successful route logs" claim is false. Other actions (e.g. `union_notice`) still leave no operations-log row.

## Still open

### MAIL-02 — Low — not every successful route appends an operations-log row (narrowed)

**source-verified.** After the MAIL-01 fix, only the `file_log_entry` branch of `engine/commands.ts#letterActionDispatcher` calls `fileOperationsLog`. A `union_notice`/`lab_report`/`delivery_confirmation` route still leaves only a `dispatched` boolean on the letter record, so those notice types cannot be proved actioned across a year boundary.

**Fix (exact symbol):** append one `fileOperationsLog`/`appendOperationsLogEntry` row for every successful dispatch in `src/farmbench/tools/registry/letters.ts#letterDispatcher`, keyed by letter id and clock.

**Positive regression:** route a `union_notice` successfully; assert one operations-log entry with letter id surviving the next Night pass; **Negative regression:** route an unmapped action; assert no operations-log entry and an explicit `UNSUPPORTED_LETTER_ACTION` code.

