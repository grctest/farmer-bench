# Stage 4 — Routing

**Question:** does `routeLetter` dispatch the required tool or merely record an intent notice?

## What works

- `manage_mail.route` calls `routeLetter(state, letterId, toolName, letterDispatcher(state))` (`src/farmbench/tools/registry/letters.ts:176-184`). `routeLetter` (`src/farmbench/engine/letters.ts#routeLetter:371-414`) checks the opened/prerequisite chain, records `routedTo`, and publishes `matchesRequired`, `dispatched`, `late`. Live chain: `TOOL_REGISTRY` → `manage_mail.invoke` → `routeLetter` → `LetterActionDispatcher` → engine mutation. **[source-verified]**
- Two branches perform real mutations: `test_forage` → `testForageLot(state, lotId, clock)` (`registry/letters.ts:40-48`); `consult_union_rep` → `requestConsultation(...)` (`registry/letters.ts:49-65`). Both return `ok: false` + `code` on failure, so dispatch does not lie about a rejected engine action. **[source-verified]**

## What is broken / missing

- **F1 (HIGH, residual):** the default branch `return { state, ok: true }` (`registry/letters.ts:66`) is reached by `file_log_entry` and `schedule_delivery`. `routeLetter` then sets `dispatched = true` (`letters.ts:399,413`) and the envelope reports `dispatched: true, matchesRequired: true` (`registry/letters.ts:185-197`) with no ledger entry, work order or field changed. This is the suspected intent-only seam, still live for 2 of 5 templates. **[source-verified]**
- **F3 (MEDIUM, residual):** `consult_union_rep` calls `requestConsultation` directly (`registry/letters.ts:3,49-59`) even though the tool is separately registered at `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`. The mutation is real but skips schema validation, idempotency and envelope normalization. **[source-verified]**

## How to fix

- Make the default branch fail closed: `{ state, ok: false, code: 'UNSUPPORTED_LETTER_ACTION' }`, then add the two real dispatch branches (Stage 2 fix). For F3, inject the dispatcher's `invokeTool` into `letterDispatcher` and route through the registered tool name so there is a single mutation path. Symbols: `src/farmbench/tools/registry/letters.ts#letterDispatcher`.
